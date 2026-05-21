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
        @InvocableVariable(label='Persona Type' description='Fan persona: superfan, statsNerd, atmosphereLover, playerLoyalist, dramaAddict, powerFan' required=true)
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
                String persona = String.isBlank(input.personaType) ? 'powerFan' : input.personaType.trim();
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
            'dramaAddict' => new List<Object>{
                clip('c1', 'Best Super Overs in IPL History | Greatest Tie-Breakers',
                    ytSearch('best super overs IPL history greatest tie breakers'),
                    'The most dramatic super overs in IPL history — when one over decides everything.'),
                clip('c2', 'Rinku Singh 5 Sixes off Last 5 Balls | The Greatest Last-Over Chase',
                    ytSearch('Rinku Singh 5 sixes last 5 balls Gujarat Titans IPL 2023'),
                    'The most viral IPL moment ever — Rinku Singh steals an impossible win with the last 5 balls.'),
                clip('c3', 'Greatest IPL Last-Over Finishes | Nail-Biting Chases Compilation',
                    ytSearch('greatest IPL last over finishes nail biting chases compilation'),
                    'Every heartbreak and miracle finish — the most tense last overs in IPL history.')
            },
            'powerFan' => new List<Object>{
                clip('c1', 'Chris Gayle 175 Not Out | The Most Destructive T20 Innings Ever',
                    ytSearch('Chris Gayle 175 not out full highlights IPL 2013 world record'),
                    '17 sixes, 66 balls — the greatest power-hitting innings in T20 cricket history.'),
                clip('c2', 'Glenn Maxwell 201 Not Out with Cramps | The Miracle Innings',
                    ytSearch('Glenn Maxwell 201 not out cramps RCB IPL 2023'),
                    'Maxwell played the greatest T20 innings ever — 201* against DC while barely able to run.'),
                clip('c3', 'IPL Best Sixes Ever | Power Hitting Compilation All Time',
                    ytSearch('IPL best sixes ever power hitting compilation all time biggest'),
                    'The longest, cleanest and most outrageous sixes ever struck in IPL history.')
            }
        };

        return clipsByPersona.containsKey(persona) ? clipsByPersona.get(persona) : clipsByPersona.get('powerFan');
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
            'powerFan' => new List<Object>{
                merch('m1', teamShort + ' Official Home Jersey 2025', '₹1,499', 'Apparel', shopUrl),
                merch('m2', 'IPL Greatest Sixes — Collector\'s Edition Poster', '₹799', 'Collectibles', FALLBACK_SHOP),
                merch('m3', teamShort + ' Power Hitter Training Tee', '₹999', 'Apparel', shopUrl),
                merch('m4', 'IPL 2025 Season Cap (Official)', '₹599', 'Apparel', shopUrl)
            },
            'dramaAddict' => new List<Object>{
                merch('m1', teamShort + ' Official Home Jersey 2025', '₹1,499', 'Apparel', shopUrl),
                merch('m2', 'IPL Super Over & Last-Over Moments Poster', '₹599', 'Collectibles', FALLBACK_SHOP),
                merch('m3', teamShort + ' 2025 Season Cap (Official)', '₹799', 'Apparel', shopUrl),
                merch('m4', 'IPL Greatest Finishes — Coffee Table Book', '₹1,299', 'Collectibles', FALLBACK_SHOP)
            }
        };

        return merchByPersona.containsKey(persona) ? merchByPersona.get(persona) : merchByPersona.get('powerFan');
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
            'powerFan' => new Map<String, Object>{
                'name'        => 'SRH vs MI — Rajiv Gandhi Stadium Power Spectacular',
                'date'        => 'April 20, 2025',
                'venue'       => 'Rajiv Gandhi International Stadium',
                'city'        => 'Hyderabad',
                'description' => 'SRH broke the IPL record for highest team total in 2024 at this very ground. Travis Head, Abhishek Sharma, Klaasen — if you\'re here for sixes and 220+ totals, this is your match.',
                'ticketUrl'   => 'https://www.district.in/events/ipl-ticket-booking'
            },
            'dramaAddict' => new Map<String, Object>{
                'name'        => 'MI vs KKR — Wankhede Last-Over Thriller',
                'date'        => 'April 27, 2025',
                'venue'       => 'Wankhede Stadium',
                'city'        => 'Mumbai',
                'description' => 'MI vs KKR has produced more super overs and last-ball finishes than any other IPL fixture. If you live for drama, this is the match built for you — unpredictable, relentless and electric.',
                'ticketUrl'   => 'https://www.district.in/events/ipl-ticket-booking'
            }
        };

        Map<String, Object> matched = matchByPersona.containsKey(persona)
            ? matchByPersona.get(persona)
            : matchByPersona.get('powerFan');

        // Override with team-specific match if we know the team
        if (String.isNotBlank(team) && (persona == 'superfan' || persona == 'playerLoyalist')) {
            matched.put('description', matched.get('description') + ' As a ' + team + ' fan, this is a must-attend.');
        }

        matched.put('status', 'Available');
        return matched;
    }
}
