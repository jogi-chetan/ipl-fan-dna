import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const jsforce = require('jsforce');
const { randomUUID } = crypto;

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------
const {
  PORT = 3001,
  SF_ORG_URL,
  SF_API_VERSION = 'v66.0',
  SF_BOT_ID,
  SF_BOT_API_NAME = 'IPL_Fan_Coach',
  SF_USERNAME,
  SF_PASSWORD,           // password + security token for production
  SF_CLIENT_ID,
  SF_CLIENT_SECRET,
  HMAC_SECRET = 'ipl-fan-dna-secret-2025',
  FRONTEND_URL = 'http://localhost:5173',
  NODE_ENV = 'development',
} = process.env;

const SF_BASE = `${SF_ORG_URL}/services/data/${SF_API_VERSION}`;
const IS_PROD = NODE_ENV === 'production';

// Agentforce Sessions API — try all three endpoint variants (same as sf CLI)
const AGENT_BASES = [
  'https://api.salesforce.com/einstein/ai-agent/v1',
  'https://test.api.salesforce.com/einstein/ai-agent/v1',
  'https://dev.api.salesforce.com/einstein/ai-agent/v1',
];

// ---------------------------------------------------------------------------
// jsforce connection — cached, auto-refreshes on 401
// ---------------------------------------------------------------------------
let _conn = null;

// Agentforce "named user" JWT token cache (separate from the SF access token)
let _agentToken = null;
let _agentTokenExpiry = 0;

async function getConnection() {
  // Always get a fresh token via refresh — don't cache the connection
  // (access tokens expire in ~2h; SFDX refresh tokens don't expire)

  const { SF_ACCESS_TOKEN, SFDX_AUTH_URL } = process.env;
  const { default: fetch } = await import('node-fetch');

  let accessToken;

  if (SFDX_AUTH_URL) {
    // PREFERRED (dev + prod): refresh token never expires — always use this first
    // PRODUCTION: parse SFDX auth URL and refresh — format: force://clientId:secret:refreshToken@instanceUrl
    // e.g. force://PlatformCLI::5Aep...@storm-xxx.my.salesforce.com
    const match = SFDX_AUTH_URL.match(/^force:\/\/([^:]*):([^:]*):([^@]+)@(.+)$/);
    if (!match) throw new Error('Invalid SFDX_AUTH_URL format');
    const [, clientId, , refreshToken] = match;

    const res = await fetch(`${SF_ORG_URL}/services/oauth2/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: clientId || 'PlatformCLI',
        refresh_token: refreshToken,
      }).toString(),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Token refresh failed: ${err}`);
    }
    const data = await res.json();
    accessToken = data.access_token;

  } else if (SF_ACCESS_TOKEN) {
    // FALLBACK: raw access token from sf CLI (expires in ~2h, use only if no SFDX_AUTH_URL)
    accessToken = SF_ACCESS_TOKEN;
  } else {
    throw new Error('Set SFDX_AUTH_URL (preferred) or SF_ACCESS_TOKEN in environment');
  }

  const conn = new jsforce.Connection({
    instanceUrl: SF_ORG_URL,
    accessToken,
    version: SF_API_VERSION.replace('v', ''),
  });

  _conn = conn;
  return conn;
}

// Get the Agentforce "named user" JWT — required for Agentforce Sessions API
// Mirrors sf CLI useNamedUserJwt(): sends SF access token as Cookie sid,
// receives a separate Agentforce JWT in access_token field.
// Must use node-fetch directly — jsforce conn.request() follows redirects to HTML.
async function getAgentToken() {
  if (_agentToken && Date.now() < _agentTokenExpiry) return _agentToken;

  const conn = await getConnection();
  const sfAccessToken = conn.accessToken;

  const { default: fetch } = await import('node-fetch');
  const res = await fetch(`${SF_ORG_URL}/agentforce/bootstrap/nameduser`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `sid=${sfAccessToken}`,
      'Authorization': `Bearer ${sfAccessToken}`,
    },
  });

  if (!res.ok) throw new Error(`Bootstrap failed ${res.status}: ${await res.text()}`);
  const data = await res.json();

  if (!data.access_token) throw new Error(`Bootstrap returned no access_token: ${JSON.stringify(data)}`);

  _agentToken = data.access_token;
  _agentTokenExpiry = Date.now() + 90 * 60 * 1000; // 90 min (Agentforce JWT is longer-lived)
  console.log('[agent-token] Obtained Agentforce named user JWT');
  return _agentToken;
}

// SOQL query via jsforce
async function sfQuery(soql) {
  const conn = await getConnection();
  return conn.query(soql);
}

// Agentforce Sessions API — uses the named user JWT and the preview endpoint
// Mirrors exactly what sf CLI does in useNamedUserJwt + requestWithEndpointFallback
async function agentRequest(path, options = {}) {
  const agentToken = await getAgentToken();
  let lastErr;

  // Use the production agent path at /v1 (not the preview script path at /v1.1)
  for (const baseHost of ['https://api.salesforce.com', 'https://test.api.salesforce.com', 'https://dev.api.salesforce.com']) {
    const url = `${baseHost}/einstein/ai-agent/v1${path}`;
    try {
      const { default: fetch } = await import('node-fetch');
      const fetchOpts = {
        method: options.method || 'GET',
        headers: {
          'Authorization': `Bearer ${agentToken}`,
          'Content-Type': 'application/json',
          'x-client-name': 'afdx',
          'x-attributed-client': 'no-builder',
          ...(options.headers || {}),
        },
      };
      if (options.body) fetchOpts.body = options.body;
      const res = await fetch(url, fetchOpts);
      if (res.status === 404) { lastErr = new Error(`404 ${url}`); continue; }
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Agentforce API ${res.status}: ${text}`);
      }
      if (res.status === 204 || options.method === 'DELETE') return {};
      return res.json();
    } catch (err) {
      if (err.message?.includes('404')) { lastErr = err; continue; }
      throw err;
    }
  }
  throw lastErr || new Error('Agentforce API unreachable');
}

// ---------------------------------------------------------------------------
// Session state tracking
// ---------------------------------------------------------------------------
const sessionState = new Map(); // sessionId → { turns, conversationText, profileId }

// ---------------------------------------------------------------------------
// Persona/team detection helpers (same as before)
// ---------------------------------------------------------------------------
function detectTeam(text) {
  const t = text.toLowerCase();
  if (t.includes('mumbai') || t.includes('rohit') || t.includes('bumrah') || t.includes('wankhede') || t.includes('paltan')) return 'Mumbai Indians';
  if (t.includes('chennai') || t.includes('csk') || t.includes('dhoni') || t.includes('chepauk') || t.includes('jadeja') || t.includes('whistle podu')) return 'Chennai Super Kings';
  if (t.includes('rcb') || t.includes('royal challenger') || t.includes('kohli') || t.includes('bangalore') || t.includes('bengaluru') || t.includes('abd') || t.includes('de vilier') || t.includes('chinnaswamy')) return 'Royal Challengers Bengaluru';
  if (t.includes('kkr') || t.includes('kolkata') || t.includes('knight rider') || t.includes('russell') || t.includes('narine') || t.includes('eden') || t.includes('rinku')) return 'Kolkata Knight Riders';
  if (t.includes('rajasthan') || t.includes('sanju') || t.includes('jaiswal') || t.includes('buttler') || t.includes('warne') || t.includes('royals')) return 'Rajasthan Royals';
  if (t.includes('sunriser') || t.includes('srh') || t.includes('hyderabad') || t.includes('warner') || t.includes('rashid') || t.includes('travis head')) return 'Sunrisers Hyderabad';
  if (t.includes('delhi') || t.includes('pant') || t.includes('sehwag') || t.includes('capitals') || t.includes('daredevil')) return 'Delhi Capitals';
  if (t.includes('punjab') || t.includes('pbks') || t.includes('kxip') || t.includes('gayle') || t.includes('miller') || t.includes('arshdeep')) return 'Punjab Kings';
  if (t.includes('gujarat') || t.includes('shubman') || t.includes('gill') || t.includes('hardik') || t.includes('titans')) return 'Gujarat Titans';
  if (t.includes('lucknow') || t.includes('lsg') || t.includes('kl rahul') || t.includes('pooran') || t.includes('super giant')) return 'Lucknow Super Giants';
  return 'Mumbai Indians';
}

function detectPersona(text) {
  const t = text.toLowerCase();

  // Q4 — Fan Interest signals (primary classifier)
  const isDataNerd      = t.includes('data nerd') || t.includes('stats') || t.includes('statistic') || t.includes('economy rate') || t.includes('nrr') || t.includes('strike rate') || t.includes('analytics') || t.includes('numbers');
  const isAtmosphere    = t.includes('atmosphere') || t.includes('stadium') || t.includes('festival') || t.includes('crowd') || t.includes('vibe') || t.includes('bollywood') || t.includes('experience');
  const isDieHard       = t.includes('die-hard') || t.includes('die hard') || t.includes('every match') || t.includes('all match') || t.includes('never miss') || t.includes('lifelong') || t.includes('always support');
  const isCasual        = t.includes('casual') || t.includes('big game') || t.includes('big match') || t.includes('sometimes') || t.includes('occasionally') || t.includes('entertainment');

  // Q3 — Game Interest signals (secondary, refines casual)
  const likesHighScoring = t.includes('high scoring') || t.includes('high-scoring') || t.includes('slug') || t.includes('six') || t.includes('sixes') || t.includes('220') || t.includes('230') || t.includes('power hit');
  const likesDrama       = t.includes('tense') || t.includes('last over') || t.includes('last ball') || t.includes('super over') || t.includes('nail') || t.includes('thriller') || t.includes('finish') || t.includes('chase');

  // Q2 — Player Interest signals (refines die-hard)
  const isPlayerFirst   = t.includes('player') && (t.includes('follow') || t.includes('favourite') || t.includes('favorite') || t.includes('love') || t.includes('devotee'));

  // Classification: Q4 is primary driver
  if (isDataNerd)    return 'statsNerd';
  if (isAtmosphere)  return 'atmosphereLover';

  if (isDieHard) {
    if (isPlayerFirst) return 'playerLoyalist';
    return 'superfan';
  }

  if (isCasual || likesDrama || likesHighScoring) {
    if (likesDrama && !likesHighScoring) return 'dramaAddict';
    if (likesHighScoring)               return 'powerFan';
    return 'powerFan'; // default casual
  }

  // Fallback: check Q2 player devotion signals
  if (isPlayerFirst) return 'playerLoyalist';

  return 'superfan'; // default die-hard
}

function detectPlayers(text) {
  const t = text.toLowerCase();
  // Each entry: [canonical full name, ...aliases/keywords to match]
  const players = [
    ['MS Dhoni',          'dhoni', 'ms dhoni', 'msd', 'captain cool', 'thala'],
    ['Virat Kohli',       'kohli', 'virat', 'king kohli', 'king virat'],
    ['Rohit Sharma',      'rohit', 'hitman', 'rohit sharma'],
    ['Jasprit Bumrah',    'bumrah', 'jasprit'],
    ['Ravindra Jadeja',   'jadeja', 'jaddu', 'ravindra jadeja'],
    ['AB de Villiers',    'ab de villiers', 'abd', 'mr 360', 'de villiers', 'abdevilliers'],
    ['Chris Gayle',       'gayle', 'universe boss', 'chris gayle'],
    ['Shane Warne',       'warne', 'shane warne'],
    ['Lasith Malinga',    'malinga', 'lasith'],
    ['Kieron Pollard',    'pollard', 'kieron', 'polly'],
    ['David Warner',      'warner', 'david warner', 'davey warner'],
    ['Rashid Khan',       'rashid', 'rashid khan'],
    ['Andre Russell',     'russell', 'andre russell', 'dre russ'],
    ['Sunil Narine',      'narine', 'sunil narine'],
    ['Jos Buttler',       'buttler', 'jos buttler'],
    ['Brendon McCullum',  'mccullum', 'brendon'],
    ['Adam Gilchrist',    'gilchrist', 'gilly', 'adam gilchrist'],
    ['Faf du Plessis',    'faf', 'du plessis', 'faafu'],
    ['Dwayne Bravo',      'bravo', 'dj bravo', 'champion', 'dwayne bravo'],
    ['Imran Tahir',       'tahir', 'imran tahir'],
    ['Glenn Maxwell',     'maxwell', 'big show', 'glenn maxwell'],
    ['Kagiso Rabada',     'rabada', 'kagiso'],
    ['Pat Cummins',       'cummins', 'pat cummins'],
    ['Shubman Gill',      'gill', 'shubman'],
    ['Yashasvi Jaiswal',  'jaiswal', 'yashasvi'],
    ['Suryakumar Yadav',  'suryakumar', 'sky', 'surya'],
    ['Rinku Singh',       'rinku'],
    ['Hardik Pandya',     'hardik', 'hardik pandya'],
    ['Ruturaj Gaikwad',   'ruturaj', 'gaikwad'],
    ['KL Rahul',          'kl rahul', 'rahul', 'k.l. rahul'],
    ['Sanju Samson',      'sanju', 'samson'],
    ['Mohammed Siraj',    'siraj', 'mohammed siraj'],
    ['Travis Head',       'travis head', 'travis'],
    ['Heinrich Klaasen',  'klaasen', 'heinrich'],
    ['Sachin Tendulkar',  'sachin', 'tendulkar', 'master blaster', 'little master'],
    ['Yuvraj Singh',      'yuvraj', 'yuvi'],
    ['Sourav Ganguly',    'ganguly', 'dada', 'sourav'],
  ];

  const found = [];
  for (const [canonical, ...aliases] of players) {
    if (aliases.some(alias => t.includes(alias))) {
      found.push(canonical);
      if (found.length >= 3) break;
    }
  }
  return JSON.stringify(found);
}

async function createProfileViaApex(sessionId, conversationText) {
  const personaType  = detectPersona(conversationText);
  const favoriteTeam = detectTeam(conversationText);
  const favoritePlayers = detectPlayers(conversationText);

  const conn = await getConnection();

  // Execute Anonymous Apex to call the invocable action
  const apex = `
    IPLCreateFanProfile.InputParams p = new IPLCreateFanProfile.InputParams();
    p.sessionId       = '${sessionId.replace(/'/g,"\\'")}';
    p.personaType     = '${personaType}';
    p.favoriteTeam    = '${favoriteTeam.replace(/'/g,"\\'")}';
    p.favoritePlayers = '${favoritePlayers.replace(/'/g,"\\'")}';
    List<IPLCreateFanProfile.OutputParams> res = IPLCreateFanProfile.createProfile(
      new List<IPLCreateFanProfile.InputParams>{ p });
    System.debug('PROFILE_ID:' + res[0].profileId);
  `;

  const result = await conn.tooling.executeAnonymous(apex);

  if (result.debugLog) {
    const m = result.debugLog.match(/PROFILE_ID:([A-Za-z0-9]{15,18})/);
    if (m) return m[1];
  }

  // Fallback: query by session ID
  const q = await sfQuery(`SELECT Id FROM Fan_Profile__c WHERE Session_Id__c = '${sessionId.replace(/'/g,"\\'")}' ORDER BY CreatedDate DESC LIMIT 1`);
  if (q.records?.length > 0) return q.records[0].Id;
  return null;
}

// ---------------------------------------------------------------------------
// Express app
// ---------------------------------------------------------------------------
const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: IS_PROD ? true : FRONTEND_URL, credentials: true }));

// Raw body capture for HMAC
app.use(express.json({
  verify: (req, _res, buf) => { req.rawBody = buf.toString(); },
}));
app.use((req, _res, next) => { if (req.rawBody === undefined) req.rawBody = ''; next(); });

// Serve built frontend in production
if (IS_PROD) {
  const distDir = path.join(__dirname, '..', 'frontend', 'dist');
  app.use(express.static(distDir));
}

// ---------------------------------------------------------------------------
// HMAC middleware
// ---------------------------------------------------------------------------
function verifyHmac(req, res, next) {
  const ts  = req.headers['x-timestamp'];
  const sig = req.headers['x-signature'];
  if (!ts || !sig) return res.status(401).json({ error: 'Missing HMAC headers' });
  if (Date.now() - Number(ts) > 5 * 60 * 1000) return res.status(401).json({ error: 'Timestamp expired' });
  const expected = crypto.createHmac('sha256', HMAC_SECRET).update(`${ts}:${req.rawBody}`).digest('hex');
  if (!crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(sig, 'hex'))) {
    return res.status(401).json({ error: 'Invalid signature' });
  }
  next();
}

// ---------------------------------------------------------------------------
// Health check
// ---------------------------------------------------------------------------
app.get('/health', (_req, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));

// ---------------------------------------------------------------------------
// Route 1: GET /api/v1/start-session
// ---------------------------------------------------------------------------
app.get('/api/v1/start-session', verifyHmac, async (req, res) => {
  try {
    const sessionResponse = await agentRequest(`/agents/${SF_BOT_ID}/sessions`, {
      method: 'POST',
      body: JSON.stringify({
        externalSessionKey: randomUUID(),
        instanceConfig: { endpoint: SF_ORG_URL },
        variables: [],
        parameters: {},
        streamingCapabilities: { chunkTypes: ['Text'] },
        bypassUser: true,
      }),
    });

    const sessionId = sessionResponse.sessionId;
    if (!sessionId) throw new Error('No sessionId returned from Agentforce');

    const welcomeMsg = sessionResponse.messages?.map(m => m.message).join(' ')
      || "Welcome to IPL Fan DNA! I'm your IPL Fan Coach — let's discover your cricket soul. Which IPL team do you support, and have you always followed them?";

    res.json({ sessionId, messages: [{ role: 'agent', content: welcomeMsg }] });
  } catch (err) {
    console.error('[start-session]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// Route 2: POST /api/v1/send-streaming-message
// ---------------------------------------------------------------------------
app.post('/api/v1/send-streaming-message', verifyHmac, async (req, res) => {
  const { sessionId, message, sequenceId } = req.body;
  if (!sessionId || !message) return res.status(400).json({ error: 'sessionId and message are required' });

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  const sendChunk = (text) => {
    res.write(`event: TEXT_CHUNK\ndata: ${JSON.stringify({ message: { message: text } })}\n\n`);
  };

  if (!sessionState.has(sessionId)) {
    sessionState.set(sessionId, { turns: 0, conversationText: '', profileId: null });
  }
  const state = sessionState.get(sessionId);
  state.conversationText += ' ' + message;
  state.turns += 1;

  try {
    const msgResponse = await agentRequest(`/sessions/${encodeURIComponent(sessionId)}/messages`, {
      method: 'POST',
      body: JSON.stringify({
        message: { sequenceId: sequenceId ?? Date.now(), type: 'Text', text: message },
        variables: [],
        parameters: {},
      }),
    });

    const responseText = msgResponse.messages?.map(m => m.message ?? m.text).join(' ')
      ?? msgResponse.message ?? '';

    state.conversationText += ' ' + responseText;

    // Check if agent itself created a profile
    const agentProfileMatch = responseText.match(/Profile\s+ID[:\s]+([A-Za-z0-9]{15,18})/i);
    let profileId = agentProfileMatch ? agentProfileMatch[1] : null;

    // Backend creates profile after turn 4 (one per question) if agent didn't
    if (!profileId && !state.profileId && state.turns >= 4) {
      console.log(`[send] Turn ${state.turns} — creating profile from backend`);
      try {
        profileId = await createProfileViaApex(sessionId, state.conversationText);
        console.log(`[send] Profile created: ${profileId}`);
      } catch (e) {
        console.error('[send] Profile creation error:', e.message);
      }
    }

    if (profileId) state.profileId = profileId;

    let finalText = responseText;
    if (state.profileId) {
      const profileUrl = `${IS_PROD ? '' : FRONTEND_URL}/profile/${state.profileId}`;
      if (!finalText.includes('/profile/')) {
        finalText += `\n\n🎉 Your IPL Fan DNA profile is ready!\nProfile ID: ${state.profileId}\n\n🔗 [View your IPL Fan DNA Profile](${profileUrl})`;
      }
    }

    const words = finalText.split(' ');
    for (let i = 0; i < words.length; i++) {
      sendChunk(i === 0 ? words[i] : ' ' + words[i]);
      await new Promise(r => setTimeout(r, 25));
    }
    res.end();
  } catch (err) {
    console.error('[send-streaming-message]', err.message);
    sendChunk('Sorry, something went wrong. Please try again.');
    res.end();
  }
});

// ---------------------------------------------------------------------------
// Route 3: GET /api/v1/profile/:profileId
// ---------------------------------------------------------------------------
app.get('/api/v1/profile/:profileId', verifyHmac, async (req, res) => {
  const { profileId } = req.params;
  if (!profileId || profileId === 'demo') return res.status(400).json({ error: 'Valid profileId required' });

  const soql = `SELECT Id, Session_Id__c, Persona_Type__c, Persona_Title__c, Persona_Description__c,
    Favorite_Team__c, Favorite_Players__c, Fandom_Style__c, Recommended_Content__c
    FROM Fan_Profile__c WHERE Id = '${profileId.replace(/'/g, "\\'")}'`;

  try {
    const data = await sfQuery(soql);
    if (!data.records?.length) return res.status(404).json({ error: 'Profile not found' });

    const r = data.records[0];
    let favoritePlayers = [];
    if (r.Favorite_Players__c) {
      try { const p = JSON.parse(r.Favorite_Players__c); favoritePlayers = Array.isArray(p) ? p : [p]; }
      catch { favoritePlayers = r.Favorite_Players__c.split(',').map(s => s.trim()).filter(Boolean); }
    }

    let recommendedClips = [], recommendedMerch = [], upcomingMatch = null;
    if (r.Recommended_Content__c) {
      try {
        const c = JSON.parse(r.Recommended_Content__c);
        recommendedClips = c.clips ?? c.recommendedClips ?? [];
        recommendedMerch = c.merch  ?? c.recommendedMerch  ?? [];
        upcomingMatch    = c.upcomingMatch ?? c.match ?? null;
      } catch { console.warn('[profile] Could not parse Recommended_Content__c'); }
    }

    res.json({
      profileId: r.Id, sessionId: r.Session_Id__c,
      personaType: r.Persona_Type__c, personaTitle: r.Persona_Title__c,
      personaDescription: r.Persona_Description__c, favoriteTeam: r.Favorite_Team__c,
      favoritePlayers, fandomStyle: r.Fandom_Style__c,
      recommendedClips, recommendedMerch, upcomingMatch,
    });
  } catch (err) {
    console.error('[profile]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// Route 4: DELETE /api/v1/delete-session
// ---------------------------------------------------------------------------
app.delete('/api/v1/delete-session', verifyHmac, async (req, res) => {
  const { sessionId } = req.body;
  if (!sessionId) return res.status(400).json({ error: 'sessionId is required' });
  try {
    await agentRequest(`/sessions/${encodeURIComponent(sessionId)}`, { method: 'DELETE' });
    sessionState.delete(sessionId);
    res.json({ success: true });
  } catch {
    sessionState.delete(sessionId);
    res.json({ success: true });
  }
});

// ---------------------------------------------------------------------------
// SPA catch-all — serve frontend for all non-API routes in production
// ---------------------------------------------------------------------------
if (IS_PROD) {
  app.get('*', (_req, res) => {
    res.sendFile(path.join(__dirname, '..', 'frontend', 'dist', 'index.html'));
  });
}

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------
app.listen(PORT, () => {
  console.log(`\nIPL Fan DNA backend listening on http://localhost:${PORT}`);
  console.log(`  SF org  : ${SF_ORG_URL}`);
  console.log(`  Bot ID  : ${SF_BOT_ID}`);
  console.log(`  Mode    : ${NODE_ENV}\n`);
});
