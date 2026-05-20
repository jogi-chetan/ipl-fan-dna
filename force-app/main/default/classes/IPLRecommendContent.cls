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
    private static List<Object> buildClips(String persona) {
        Map<String, List<Object>> clipsByPersona = new Map<String, List<Object>>{
            'superfan' => new List<Object>{
                clip('c1', 'IPL Greatest Finishes of All Time | Top 10 Last-Ball Thrillers', '18:42', 'https://www.youtube.com/watch?v=ipl-greatest-finishes', 'Relive the most heart-stopping last-ball finishes in IPL history.'),
                clip('c2', 'MS Dhoni: The Finisher — Every IPL Winning Six', '22:15', 'https://www.youtube.com/watch?v=dhoni-winning-sixes', 'Every match-winning six Dhoni has hit in IPL, compiled.'),
                clip('c3', 'IPL All 10 Title-Winning Moments | Championship Celebrations', '14:30', 'https://www.youtube.com/watch?v=ipl-all-titles', 'All 10 IPL trophy lifts — from Warne\'s miracle 2008 to the present day.')
            },
            'statsNerd' => new List<Object>{
                clip('c1', 'IPL Data Deep Dive: Strike Rates, Economy & Win Probability Explained', '21:08', 'https://www.youtube.com/watch?v=ipl-data-deep-dive', 'How analysts use ball-by-ball data to predict IPL match outcomes.'),
                clip('c2', 'The Science of Death Bowling: Jasprit Bumrah vs The World', '16:44', 'https://www.youtube.com/watch?v=bumrah-death-bowling', 'A frame-by-frame breakdown of Bumrah\'s yorker mechanics and economy trends.'),
                clip('c3', 'IPL Auction Strategy Explained: How Teams Build Squads', '19:20', 'https://www.youtube.com/watch?v=ipl-auction-strategy', 'From base price to retention — the numbers behind every IPL mega-auction.')
            },
            'atmosphereLover' => new List<Object>{
                clip('c1', 'Eden Gardens ROARS: KKR\'s Greatest Home Crowd Moments', '12:30', 'https://www.youtube.com/watch?v=eden-gardens-atmosphere', 'The deafening roar of 68,000 fans at Eden Gardens — IPL\'s greatest crowd energy.'),
                clip('c2', 'Wankhede at Night: Mumbai Indians\' Electric Atmosphere | Best Fan Moments', '10:15', 'https://www.youtube.com/watch?v=wankhede-atmosphere', 'The sea breeze, the lights, the crowd — Wankhede on match night is unmatched.'),
                clip('c3', 'IPL Opening Ceremony: Best Performances & Stadium Spectacles', '15:48', 'https://www.youtube.com/watch?v=ipl-opening-ceremony', 'Bollywood, fireworks, and cricket — the greatest IPL opening ceremony moments.')
            },
            'playerLoyalist' => new List<Object>{
                clip('c1', 'AB de Villiers: The 10 Greatest IPL Innings Ever | Mr. 360 Tribute', '24:00', 'https://www.youtube.com/watch?v=abd-greatest-innings', 'From his 133* at Wankhede to his fastest IPL century — ABD\'s finest in the IPL.'),
                clip('c2', 'Chris Gayle\'s 175*: The Greatest T20 Innings Ever | Full Highlights', '28:10', 'https://www.youtube.com/watch?v=gayle-175-highlights', 'Relive Gayle\'s world-record 175* vs Pune Warriors India — 17 sixes, 66 balls.'),
                clip('c3', 'MS Dhoni vs MS Dhoni: Calm Under Pressure | IPL Defining Moments', '20:05', 'https://www.youtube.com/watch?v=dhoni-pressure-moments', 'The mind, the gloves, the bat — Dhoni at his greatest across 16 IPL seasons.')
            },
            'weekendCasual' => new List<Object>{
                clip('c1', 'IPL Top 50 Sixes of All Time | Greatest Hits Compilation', '16:00', 'https://www.youtube.com/watch?v=ipl-top-50-sixes', 'Pure entertainment — the 50 biggest sixes ever hit in IPL history.'),
                clip('c2', 'Rinku Singh\'s Impossible 5 Sixes off 5 Balls | The Viral Moment', '08:22', 'https://www.youtube.com/watch?v=rinku-5-sixes', 'The most viral IPL moment in years — Rinku Singh steals the match off the last 5 balls.'),
                clip('c3', 'Greatest IPL Run Chases | Last-Over Drama Compilation', '20:30', 'https://www.youtube.com/watch?v=ipl-run-chases', 'The best come-from-behind run chases in IPL — perfect for casual match-day viewing.')
            },
            'risingFan' => new List<Object>{
                clip('c1', 'IPL for Beginners: How the Indian Premier League Works', '12:00', 'https://www.youtube.com/watch?v=ipl-beginners-guide', 'Everything you need to know to enjoy your first IPL season — teams, rules, and rivalries.'),
                clip('c2', 'Meet the IPL Stars: Rohit, Kohli, Dhoni & the Next Generation', '18:30', 'https://www.youtube.com/watch?v=ipl-stars-guide', 'The players every cricket fan needs to know — from veteran legends to rising stars.'),
                clip('c3', 'IPL\'s Most Iconic Moments: The History That Made Cricket Cool', '22:00', 'https://www.youtube.com/watch?v=ipl-iconic-moments', 'From McCullum\'s 158* on opening night (2008) to Kohli\'s long-awaited title — the moments that define IPL.')
            }
        };

        return clipsByPersona.containsKey(persona) ? clipsByPersona.get(persona) : clipsByPersona.get('weekendCasual');
    }

    private static Map<String, Object> clip(String id, String title, String duration, String url, String clipDesc) {
        return new Map<String, Object>{ 'id' => id, 'title' => title, 'duration' => duration, 'url' => url, 'description' => clipDesc };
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
                'ticketUrl'   => 'https://www.iplt20.com/tickets'
            },
            'statsNerd' => new Map<String, Object>{
                'name'        => 'CSK vs MI — The Classic Rivalry',
                'date'        => 'April 20, 2025',
                'venue'       => 'Wankhede Stadium',
                'city'        => 'Mumbai',
                'description' => 'The most analytically rich fixture in IPL history — 5x champions vs 5x champions. Powerplay vs death overs, Bumrah vs Jadeja, DRS calls under the lights. A stats nerd\'s dream match.',
                'ticketUrl'   => 'https://www.iplt20.com/tickets'
            },
            'atmosphereLover' => new Map<String, Object>{
                'name'        => 'KKR vs MI — Eden Gardens Night Match',
                'date'        => 'April 25, 2025',
                'venue'       => 'Eden Gardens',
                'city'        => 'Kolkata',
                'description' => 'Eden Gardens with 68,000 fans under floodlights is the loudest place in world cricket. The Knight Riders faithful, the drumbeats, the Bollywood music — no stadium experience compares.',
                'ticketUrl'   => 'https://www.iplt20.com/tickets'
            },
            'playerLoyalist' => new Map<String, Object>{
                'name'        => 'RCB vs CSK — The Battle of Legends',
                'date'        => 'April 18, 2025',
                'venue'       => 'M. Chinnaswamy Stadium',
                'city'        => 'Bengaluru',
                'description' => 'Virat Kohli at Chinnaswamy vs MS Dhoni in his final IPL seasons. Two legends, two iconic franchises, one electric night. If you follow players more than teams, this is your match.',
                'ticketUrl'   => 'https://www.iplt20.com/tickets'
            },
            'weekendCasual' => new Map<String, Object>{
                'name'        => 'MI vs RCB — Wankhede Weekend Blockbuster',
                'date'        => 'May 4, 2025',
                'venue'       => 'Wankhede Stadium',
                'city'        => 'Mumbai',
                'description' => 'Two of IPL\'s biggest brands, biggest stars, and biggest fan bases — perfect for a casual Sunday match with friends. Sixes, drama, and the sea breeze at Wankhede.',
                'ticketUrl'   => 'https://www.iplt20.com/tickets'
            },
            'risingFan' => new Map<String, Object>{
                'name'        => 'SRH vs GT — New Era Clash',
                'date'        => 'April 12, 2025',
                'venue'       => 'Rajiv Gandhi International Stadium',
                'city'        => 'Hyderabad',
                'description' => 'SRH and GT are two of the most exciting modern IPL teams with young guns, big hitting, and fast bowling. A great first match to attend — incredible value, electric crowd, spectacular cricket.',
                'ticketUrl'   => 'https://www.iplt20.com/tickets'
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
