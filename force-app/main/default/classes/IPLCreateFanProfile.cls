/**
 * IPLCreateFanProfile
 * Agentforce invocable action that creates a Fan_Profile__c record
 * from the IPL Fan Coach conversation and returns the record ID.
 */
public with sharing class IPLCreateFanProfile {

    public class InputParams {
        @InvocableVariable(label='Session ID' description='Unique Agentforce session identifier' required=true)
        public String sessionId;

        @InvocableVariable(label='Persona Type' description='Fan persona archetype: superfan, statsNerd, atmosphereLover, playerLoyalist, weekendCasual, risingFan' required=true)
        public String personaType;

        @InvocableVariable(label='Persona Title' description='Human-readable persona title e.g. The Stats Nerd' required=false)
        public String personaTitle;

        @InvocableVariable(label='Persona Description' description='2-sentence description of the fan persona' required=false)
        public String personaDescription;

        @InvocableVariable(label='Favorite Team' description='Fan primary IPL team name' required=false)
        public String favoriteTeam;

        @InvocableVariable(label='Favorite Players' description='JSON array of favorite player names' required=false)
        public String favoritePlayers;

        @InvocableVariable(label='Fandom Style' description='Short label e.g. Data-Driven, Player-Driven' required=false)
        public String fandomStyle;

        @InvocableVariable(label='Recommended Content' description='JSON blob from RecommendContent action — clips, merch, and upcomingMatch' required=false)
        public String recommendedContent;
    }

    public class OutputParams {
        @InvocableVariable(label='Profile ID' description='Salesforce record ID of the created Fan_Profile__c')
        public String profileId;

        @InvocableVariable(label='Success' description='True if the profile was created successfully')
        public Boolean success;

        @InvocableVariable(label='Error Message' description='Error detail if creation failed')
        public String errorMessage;
    }

    @InvocableMethod(
        label='Create IPL Fan Profile'
        description='Creates a Fan_Profile__c record from the IPL Fan Coach conversation. Returns the record ID to include in the agent response.'
        category='IPL Fan DNA'
    )
    public static List<OutputParams> createProfile(List<InputParams> inputs) {
        List<OutputParams> results = new List<OutputParams>();

        for (InputParams input : inputs) {
            OutputParams output = new OutputParams();
            try {
                // Check for existing profile with same session ID
                List<Fan_Profile__c> existing = [
                    SELECT Id, Session_Id__c FROM Fan_Profile__c
                    WHERE Session_Id__c = :input.sessionId
                    LIMIT 1
                ];

                Fan_Profile__c profile;
                if (!existing.isEmpty()) {
                    profile = existing[0];
                } else {
                    profile = new Fan_Profile__c();
                    profile.Session_Id__c = input.sessionId;
                }

                profile.Persona_Type__c        = input.personaType;
                profile.Favorite_Team__c       = input.favoriteTeam;
                profile.Favorite_Players__c    = input.favoritePlayers;

                // Auto-generate title, description, fandom style if not supplied
                profile.Persona_Title__c       = String.isNotBlank(input.personaTitle)
                    ? input.personaTitle : getPersonaTitle(input.personaType);
                profile.Persona_Description__c = String.isNotBlank(input.personaDescription)
                    ? input.personaDescription : getPersonaDescription(input.personaType);
                profile.Fandom_Style__c        = String.isNotBlank(input.fandomStyle)
                    ? input.fandomStyle : getPersonaFandomStyle(input.personaType);

                // Auto-generate recommendations if not supplied by the caller
                if (String.isNotBlank(input.recommendedContent)) {
                    profile.Recommended_Content__c = input.recommendedContent;
                } else {
                    IPLRecommendContent.InputParams recoInput = new IPLRecommendContent.InputParams();
                    recoInput.personaType  = input.personaType;
                    recoInput.favoriteTeam = input.favoriteTeam;
                    List<IPLRecommendContent.OutputParams> recos =
                        IPLRecommendContent.recommend(new List<IPLRecommendContent.InputParams>{ recoInput });
                    if (!recos.isEmpty() && recos[0].success) {
                        profile.Recommended_Content__c = recos[0].recommendationsJson;
                    }
                }

                upsert profile Session_Id__c;

                output.profileId    = profile.Id;
                output.success      = true;
                output.errorMessage = null;

            } catch (Exception e) {
                output.profileId    = null;
                output.success      = false;
                output.errorMessage = e.getMessage();
            }
            results.add(output);
        }
        return results;
    }

    // ─── Auto-generated persona metadata ─────────────────────────────────────

    private static final Map<String, String> PERSONA_TITLES = new Map<String, String>{
        'superfan'       => 'The Superfan',
        'statsNerd'      => 'The Stats Nerd',
        'atmosphereLover'=> 'The Atmosphere Lover',
        'playerLoyalist' => 'The Player Loyalist',
        'dramaAddict'    => 'The Drama Addict',
        'powerFan'       => 'The Power Fan'
    };

    private static final Map<String, String> PERSONA_DESCRIPTIONS = new Map<String, String>{
        'superfan'       => 'You watch every match and know every stat — your team\'s results define your week. Win or lose, you never switch, and no auction decision escapes your scrutiny.',
        'statsNerd'      => 'Economy rates, strike rates, NRR — you\'re always three overs ahead of the commentators. Cricket is a numbers game and you\'re winning it.',
        'atmosphereLover'=> 'The crowd roar, the Bollywood beats, the sea of team colours — you live for the stadium experience. You\'d rather watch a forgettable match live than a classic on TV.',
        'playerLoyalist' => 'You don\'t just follow a team, you follow a player. Their triumphs are yours, their setbacks hurt, and no transfer changes your loyalty.',
        'dramaAddict'    => 'Super overs, last-ball sixes, impossible chases — that\'s your IPL. A 220-run blowout bores you, but 3 wickets needed off the last ball? That\'s your religion.',
        'powerFan'       => 'You\'re here for the sixes. Gayle\'s 175, Maxwell\'s 201, Russell\'s destruction in the death overs — cricket as pure entertainment at its most explosive.'
    };

    private static final Map<String, String> PERSONA_FANDOM_STYLES = new Map<String, String>{
        'superfan'       => 'All-In',
        'statsNerd'      => 'Data-Driven',
        'atmosphereLover'=> 'Atmosphere-First',
        'playerLoyalist' => 'Player-Driven',
        'dramaAddict'    => 'Drama-First',
        'powerFan'       => 'Entertainment-First'
    };

    public static String getPersonaTitle(String personaType) {
        return PERSONA_TITLES.containsKey(personaType)
            ? PERSONA_TITLES.get(personaType) : 'The IPL Fan';
    }

    public static String getPersonaDescription(String personaType) {
        return PERSONA_DESCRIPTIONS.containsKey(personaType)
            ? PERSONA_DESCRIPTIONS.get(personaType)
            : 'A passionate IPL cricket fan who loves the game in their own unique way.';
    }

    public static String getPersonaFandomStyle(String personaType) {
        return PERSONA_FANDOM_STYLES.containsKey(personaType)
            ? PERSONA_FANDOM_STYLES.get(personaType) : 'Passionate';
    }
}
