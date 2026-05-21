/**
 * IPLRecommendContent
 * Agentforce invocable action that returns persona-specific content recommendations:
 * YouTube IPL highlight clips, team merchandise with official shop URLs, and an
 * upcoming match recommendation. Content is keyed by persona type and favourite team.
 *
 * YouTube video IDs must be verified / updated when real IPL content is curated.
 * Merch URLs default to the official team shop; fall back to iplt20.com if unavailable.
 */
public with sharing class IPLRecommendContent {

    // ─── Merchandise shops per team ───────────────────────────────────────────
    private static final Map<String, String> TEAM_SHOP = new Map<String, String>{
        'Mumbai Indians'            => 'https://shop.mumbaiindians.com/',
        'Chennai Super Kings'       => 'https://www.shopcsk.com/',
        'Royal Challengers Bengaluru' => 'https://shop.royalchallengers.com/',
        'Kolkata Knight Riders'     => 'https://shop.kkr.in/',
        'Rajasthan Royals'          => 'https://shop.rajasthanroyals.com/',
        'Sunrisers Hyderabad'       => 'https://shop.sunrisershyderabad.in/',
        'Delhi Capitals'            => 'https://shop.delhicapitals.in/',
        'Punjab Kings'              => 'https://store.punjabkings.com/',
        'Gujarat Titans'            => 'https://shop.gujarattitans.com/',
        'Lucknow Super Giants'      => 'https://shop.lucknowsupergiants.in/'
    };

    private static final String FALLBACK_SHOP = 'https://www.iplt20.com/';

    // ─── Input / Output ───────────────────────────────────────────────────────
    public class InputParams {
        @InvocableVariable(label='Persona Type' description='Fan persona: superfan, statsNerd, atmosphereLover, playerLoyalist, weekendCasual, risingFan' required=true)
        public String personaType;

        @InvocableVariable(label='Favorite Team' description='Fan primary IPL team name used to tailor merch recommendations' required=false)
        public String favoriteTeam;
    }

    public class OutputParams {
        @InvocableVariable(label='Recommendations JSON' description='JSON blob with clips, merch and upcomingMatch arrays')
        public String recommendationsJson;

        @InvocableVariable(label='Success' description='True if recommendations were generated successfully')
        public Boolean success;

        @InvocableVariable(label='Error Message' description='Error detail if generation failed')
        public String errorMessage;
    }

    @InvocableMethod(
        label='Get IPL Content Recommendations'
        description='Returns persona-specific IPL content: YouTube highlight clips, team merch with official shop URLs, and an upcoming match recommendation.'
        category='IPL Fan DNA'
    )
    public static List<OutputParams> recommend(List<InputParams> inputs) {
        List<OutputParams> results = new List<OutputParams>();

        for (InputParams input : inputs) {
            OutputParams output = new OutputParams();
            try {
                String persona = String.isBlank(input.personaType) ? 'weekendCasual' : input.personaType.trim();
                String team    = String.isBlank(input.favoriteTeam)  ? ''              : input.favoriteTeam.trim();
                String shopUrl = TEAM_SHOP.containsKey(team) ? TEAM_SHOP.get(team) : FALLBACK_SHOP;

                List<Object> clips = buildClips(persona);
                List<Object> merch = buildMerch(persona, team, shopUrl);
                Map<String, Object> match = buildMatch(persona, team);

                Map<String, Object> reco = new Map<String, Object>{
                    'clips'         => clips,
                    'merch'         => merch,
                    'upcomingMatch' => match
                };

                output.recommendationsJson = JSON.serialize(reco);
                output.success             = true;
                output.errorMessage        = null;

            } catch (Exception e) {
                output.recommendationsJson = null;
                output.success             = false;
                output.errorMessage        = e.getMessage();
            }
            results.add(output);
        }
        return results;
    }

    // ─── Clips ────────────────────────────────────────────────────────────────
    // All URLs use YouTube search so they always return live results.
    // Format: https://www.youtube.com/results?search_query=...
    private static String ytSearch(String query) {
        return 'https://www.youtube.com/results?search_query=' + EncodingUtil.urlEncode(query, 'UTF-8');
    }

    private static List<Object> buildClips(String persona) {
        Map<String, List<Object>> clipsByPersona = new Map<String, List<Object>>{
            'superfan' => new List<Object>{
                clip('c1', 'IPL Greatest Last-Ball Finishes of All Time',
                    ytSearch('IPL greatest last ball finishes all time highlights'),
                    'The most heart-stopping last-ball thrillers across all IPL seasons.'),
                clip('c2', 'MS Dhoni Every IPL Winning Six | The Finisher Compilation',
                    ytSearch('MS Dhoni IPL winning sixes compilation'),
                    'Every match-winning six Captain Cool has hit in IPL history.'),
                clip('c3', 'IPL All Title Winning Moments | All Champions 2008-2024',
                    ytSearch('IPL all title winning moments champions 2008 2024'),
                    'Every IPL trophy lift — from Warne\'s miracle 2008 to the latest champions.')
            },
            'statsNerd' => new List<Object>{
                clip('c1', 'IPL Analytics: Best Strike Rates & Economy in T20 Cricket',
                    ytSearch('IPL analytics best strike rates economy T20 cricket analysis'),
                    'How ball-by-ball data and win probability shape every IPL match.'),
                clip('c2', 'Jasprit Bumrah Death Bowling Masterclass | Yorker Analysis',
                    ytSearch('Jasprit Bumrah death bowling yorker analysis IPL'),
                    'Frame-by-frame breakdown of the world\'s best death bowler.'),
                clip('c3', 'IPL Mega Auction Strategy Explained | How Teams Build Squads',
                    ytSearch('IPL mega auction strategy explained how teams build squads'),
                    'The numbers and logic behind every IPL auction decision.')
            },
            'atmosphereLover' => new List<Object>{
                clip('c1', 'Eden Gardens IPL Atmosphere | KKR Home Crowd Best Moments',
                    ytSearch('Eden Gardens IPL atmosphere KKR crowd best moments'),
                    'The deafening roar of 68,000 fans — IPL\'s most electric ground.'),
                clip('c2', 'Wankhede Stadium Night Match | Mumbai Indians Atmosphere',
                    ytSearch('Wankhede stadium night match Mumbai Indians atmosphere IPL'),
                    'Sea breeze, floodlights and the Mumbai faithful — match night at Wankhede.'),
                clip('c3', 'IPL Opening Ceremony Best Moments | Bollywood & Cricket',
                    ytSearch('IPL opening ceremony best moments Bollywood cricket spectacle'),
                    'The greatest IPL opening ceremony performances and stadium spectacles.')
            },
            'playerLoyalist' => new List<Object>{
                clip('c1', 'AB de Villiers Greatest IPL Innings | Mr 360 Best Moments',
                    ytSearch('AB de Villiers greatest IPL innings Mr 360 best moments RCB'),
                    'ABD\'s most jaw-dropping innings — from his 133* at Wankhede to the fastest IPL ton.'),
                clip('c2', 'Chris Gayle 175 Not Out Full Highlights | World Record T20 Innings',
                    ytSearch('Chris Gayle 175 not out full highlights world record T20 IPL 2013'),
                    '17 sixes, 66 balls — the greatest T20 innings ever played.'),
                clip('c3', 'MS Dhoni IPL Greatest Moments | Calm Under Pressure',
                    ytSearch('MS Dhoni IPL greatest moments calm under pressure finishes'),
                    'The mind, the gloves, the bat — Dhoni at his greatest across 16 IPL seasons.')
            },
            'weekendCasual' => new List<Object>{
                clip('c1', 'IPL Best Sixes Ever | Biggest Hits Compilation',
                    ytSearch('IPL best sixes ever biggest hits compilation all time'),
                    'The biggest, longest and most outrageous sixes in IPL history.'),
                clip('c2', 'Rinku Singh 5 Sixes in Last Over vs Gujarat Titans | IPL 2023',
                    ytSearch('Rinku Singh 5 sixes last over Gujarat Titans IPL 2023'),
                    'The most viral IPL moment — 5 sixes off the last 5 balls to win the match.'),
                clip('c3', 'Best IPL Run Chases | Last Over Thrillers Compilation',
                    ytSearch('best IPL run chases last over thrillers compilation'),
                    'The greatest come-from-behind run chases across all IPL seasons.')
            },
            'risingFan' => new List<Object>{
                clip('c1', 'IPL Explained for Beginners | How Indian Premier League Works',
                    ytSearch('IPL explained beginners how Indian Premier League works rules teams'),
                    'Everything you need to enjoy your first IPL season — rules, teams and rivalries.'),
                clip('c2', 'Best IPL Moments for New Fans | Top Highlights to Watch First',
                    ytSearch('best IPL moments new fans top highlights cricket'),
                    'The must-watch moments that will make you fall in love with IPL cricket.'),
                clip('c3', 'IPL History From 2008 to 2024 | All Iconic Moments',
                    ytSearch('IPL history 2008 2024 all iconic moments cricket'),
                    'From McCullum\'s 158* on opening night to Kohli\'s first title — the full IPL story.')
            }
        };

        return clipsByPersona.containsKey(persona) ? clipsByPersona.get(persona) : clipsByPersona.get('weekendCasual');
    }

    private static Map<String, Object> clip(String id, String title, String url, String clipDesc) {
        return new Map<String, Object>{ 'id' => id, 'title' => title, 'url' => url, 'description' => clipDesc };
    }

    // ─── Merch ────────────────────────────────────────────────────────────────
    private static List<Object> buildMerch(String persona, String team, String shopUrl) {
        // Team display abbreviations for product names
        String teamShort = String.isBlank(team) ? 'IPL' : team.split(' ')[0];

        Map<String, List<Object>> merchByPersona = new Map<String, List<Object>>{
            'superfan' => new List<Object>{
                merch('m1', teamShort + ' Official Home Jersey 2025', '₹1,499', 'Apparel', shopUrl),
                merch('m2', teamShort + ' 2025 Season Cap (Official)', '₹799', 'Apparel', shopUrl),
                merch('m3', 'IPL 2025 Season Commemorative Plate', '₹2,499', 'Collectibles', shopUrl),
                merch('m4', teamShort + ' Squad Poster — Framed (2025)', '₹1,299', 'Collectibles', shopUrl)
            },
            'statsNerd' => new List<Object>{
                merch('m1', 'IPL Analytics Yearbook 2025 (Official)', '₹999', 'Books', FALLBACK_SHOP),
                merch('m2', teamShort + ' Performance Training Tee', '₹1,199', 'Apparel', shopUrl),
                merch('m3', 'IPL DRS & Stats Infographic Poster', '₹599', 'Collectibles', FALLBACK_SHOP),
                merch('m4', teamShort + ' Official Away Jersey 2025', '₹1,499', 'Apparel', shopUrl)
            },
            'atmosphereLover' => new List<Object>{
                merch('m1', teamShort + ' Stadium Scarf (Matchday Edition)', '₹699', 'Fan Gear', shopUrl),
                merch('m2', 'IPL Foam Hand — Giant Team Supporter', '₹399', 'Fan Gear', FALLBACK_SHOP),
                merch('m3', teamShort + ' Face Paint Kit (Official Colors)', '₹299', 'Fan Gear', shopUrl),
                merch('m4', teamShort + ' Fan Flag — Stadium Size', '₹449', 'Fan Gear', shopUrl)
            },
            'playerLoyalist' => new List<Object>{
                merch('m1', teamShort + ' Official Home Jersey 2025 (Name & Number)', '₹1,799', 'Apparel', shopUrl),
                merch('m2', 'AB de Villiers Signed RCB Mini Bat (Collectible)', '₹4,999', 'Collectibles', 'https://shop.royalchallengers.com/'),
                merch('m3', 'MS Dhoni #7 Signed CSK Cap (Limited Edition)', '₹3,999', 'Collectibles', 'https://www.shopcsk.com/'),
                merch('m4', teamShort + ' Player Legend Poster Series', '₹799', 'Collectibles', shopUrl)
            },
            'weekendCasual' => new List<Object>{
                merch('m1', 'IPL Fan T-Shirt — All Teams Edition', '₹699', 'Apparel', FALLBACK_SHOP),
                merch('m2', teamShort + ' Casual Fan Cap', '₹599', 'Apparel', shopUrl),
                merch('m3', 'IPL Coffee Mug — Limited Edition 2025', '₹449', 'Lifestyle', FALLBACK_SHOP),
                merch('m4', 'IPL Phone Case — Your Team', '₹349', 'Lifestyle', FALLBACK_SHOP)
            },
            'risingFan' => new List<Object>{
                merch('m1', 'IPL Starter Fan Kit — Cap + Tee + Scarf', '₹1,299', 'Fan Gear', FALLBACK_SHOP),
                merch('m2', teamShort + ' Official Home Jersey 2025', '₹1,499', 'Apparel', shopUrl),
                merch('m3', 'Cricket Explained: The IPL Fan\'s Handbook', '₹499', 'Books', FALLBACK_SHOP),
                merch('m4', 'IPL 2025 Season Sticker Pack (All 10 Teams)', '₹199', 'Lifestyle', FALLBACK_SHOP)
            }
        };

        return merchByPersona.containsKey(persona) ? merchByPersona.get(persona) : merchByPersona.get('weekendCasual');
    }

    private static Map<String, Object> merch(String id, String name, String price, String category, String url) {
        return new Map<String, Object>{ 'id' => id, 'name' => name, 'price' => price, 'category' => category, 'url' => url };
    }

    // ─── Match ────────────────────────────────────────────────────────────────
    private static Map<String, Object> buildMatch(String persona, String team) {
        Map<String, Map<String, Object>> matchByPersona = new Map<String, Map<String, Object>>{
            'superfan' => new Map<String, Object>{
                'name'        => 'IPL 2025 Final — The Grand Finale',
                'date'        => 'June 1, 2025',
                'venue'       => 'Narendra Modi Stadium',
                'city'        => 'Ahmedabad',
                'description' => 'The biggest night in Indian cricket. 132,000 fans, the brightest stars, and one team lifting the trophy. A superfan like you belongs in the world\'s largest cricket stadium for the IPL Final.',
                'ticketUrl'   => 'https://www.district.in/events/ipl-ticket-booking'
            },
            'statsNerd' => new Map<String, Object>{
                'name'        => 'CSK vs MI — The Classic Rivalry',
                'date'        => 'April 20, 2025',
                'venue'       => 'Wankhede Stadium',
                'city'        => 'Mumbai',
                'description' => 'The most analytically rich fixture in IPL history — 5x champions vs 5x champions. Powerplay vs death overs, Bumrah vs Jadeja, DRS calls under the lights. A stats nerd\'s dream match.',
                'ticketUrl'   => 'https://www.district.in/events/ipl-ticket-booking'
            },
            'atmosphereLover' => new Map<String, Object>{
                'name'        => 'KKR vs MI — Eden Gardens Night Match',
                'date'        => 'April 25, 2025',
                'venue'       => 'Eden Gardens',
                'city'        => 'Kolkata',
                'description' => 'Eden Gardens with 68,000 fans under floodlights is the loudest place in world cricket. The Knight Riders faithful, the drumbeats, the Bollywood music — no stadium experience compares.',
                'ticketUrl'   => 'https://www.district.in/events/ipl-ticket-booking'
            },
            'playerLoyalist' => new Map<String, Object>{
                'name'        => 'RCB vs CSK — The Battle of Legends',
                'date'        => 'April 18, 2025',
                'venue'       => 'M. Chinnaswamy Stadium',
                'city'        => 'Bengaluru',
                'description' => 'Virat Kohli at Chinnaswamy vs MS Dhoni in his final IPL seasons. Two legends, two iconic franchises, one electric night. If you follow players more than teams, this is your match.',
                'ticketUrl'   => 'https://www.district.in/events/ipl-ticket-booking'
            },
            'weekendCasual' => new Map<String, Object>{
                'name'        => 'MI vs RCB — Wankhede Weekend Blockbuster',
                'date'        => 'May 4, 2025',
                'venue'       => 'Wankhede Stadium',
                'city'        => 'Mumbai',
                'description' => 'Two of IPL\'s biggest brands, biggest stars, and biggest fan bases — perfect for a casual Sunday match with friends. Sixes, drama, and the sea breeze at Wankhede.',
                'ticketUrl'   => 'https://www.district.in/events/ipl-ticket-booking'
            },
            'risingFan' => new Map<String, Object>{
                'name'        => 'SRH vs GT — New Era Clash',
                'date'        => 'April 12, 2025',
                'venue'       => 'Rajiv Gandhi International Stadium',
                'city'        => 'Hyderabad',
                'description' => 'SRH and GT are two of the most exciting modern IPL teams with young guns, big hitting, and fast bowling. A great first match to attend — incredible value, electric crowd, spectacular cricket.',
                'ticketUrl'   => 'https://www.district.in/events/ipl-ticket-booking'
            }
        };

        Map<String, Object> matched = matchByPersona.containsKey(persona)
            ? matchByPersona.get(persona)
            : matchByPersona.get('weekendCasual');

        // Override with team-specific match if we know the team
        if (String.isNotBlank(team) && (persona == 'superfan' || persona == 'playerLoyalist')) {
            matched.put('description', matched.get('description') + ' As a ' + team + ' fan, this is a must-attend.');
        }

        matched.put('status', 'Available');
        return matched;
    }
}
