/**
 * HMAC-SHA256 using the Web Crypto API (no external dependencies)
 */

const HMAC_SECRET = 'ipl-fan-dna-secret-2025'

/**
 * Encode a string to a Uint8Array
 */
function encode(str) {
  return new TextEncoder().encode(str)
}

/**
 * Convert ArrayBuffer to hex string
 */
function bufferToHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

/**
 * Import the HMAC secret key for signing
 */
async function importKey(secret) {
  return crypto.subtle.importKey(
    'raw',
    encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
}

/**
 * Compute HMAC-SHA256 of a message using the shared secret
 * @param {string} message - The message to sign (timestamp + ':' + body)
 * @returns {Promise<string>} Hex-encoded HMAC signature
 */
export async function hmacSha256(message) {
  const key = await importKey(HMAC_SECRET)
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    encode(message)
  )
  return bufferToHex(signature)
}

/**
 * Build auth headers for a request
 * @param {string} body - The request body string ('' for GET requests)
 * @returns {Promise<{'x-timestamp': string, 'x-signature': string}>}
 */
export async function buildAuthHeaders(body = '') {
  const timestamp = Date.now().toString()
  const message = `${timestamp}:${body}`
  const signature = await hmacSha256(message)
  return {
    'x-timestamp': timestamp,
    'x-signature': signature,
  }
}
