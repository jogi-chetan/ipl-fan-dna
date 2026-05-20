/**
 * IPLGetFanProfile
 * Agentforce invocable action that retrieves a Fan_Profile__c by record ID
 * and returns the full profile as a JSON string for the frontend to consume.
 */
public with sharing class IPLGetFanProfile {

    public class InputParams {
        @InvocableVariable(label='Profile ID' description='Salesforce record ID of the Fan_Profile__c to retrieve' required=true)
        public String profileId;
    }

    public class OutputParams {
        @InvocableVariable(label='Profile JSON' description='Full fan profile serialised as a JSON string')
        public String profileJson;

        @InvocableVariable(label='Success' description='True if the profile was retrieved successfully')
        public Boolean success;

        @InvocableVariable(label='Error Message' description='Error detail if retrieval failed')
        public String errorMessage;
    }

    @InvocableMethod(
        label='Get IPL Fan Profile'
        description='Retrieves a Fan_Profile__c record by ID and returns all fields as a JSON string for the frontend chat app.'
        category='IPL Fan DNA'
    )
    public static List<OutputParams> getProfile(List<InputParams> inputs) {
        List<OutputParams> results = new List<OutputParams>();

        for (InputParams input : inputs) {
            OutputParams output = new OutputParams();
            try {
                Fan_Profile__c profile = [
                    SELECT Id, Session_Id__c, Persona_Type__c, Persona_Title__c,
                           Persona_Description__c, Favorite_Team__c, Favorite_Players__c,
                           Fandom_Style__c, Recommended_Content__c
                    FROM Fan_Profile__c
                    WHERE Id = :input.profileId
                    LIMIT 1
                ];

                Map<String, Object> profileMap = new Map<String, Object>{
                    'profileId'           => profile.Id,
                    'sessionId'           => profile.Session_Id__c,
                    'personaType'         => profile.Persona_Type__c,
                    'personaTitle'        => profile.Persona_Title__c,
                    'personaDescription'  => profile.Persona_Description__c,
                    'favoriteTeam'        => profile.Favorite_Team__c,
                    'favoritePlayers'     => profile.Favorite_Players__c,
                    'fandomStyle'         => profile.Fandom_Style__c,
                    'recommendedContent'  => profile.Recommended_Content__c
                };

                output.profileJson  = JSON.serialize(profileMap);
                output.success      = true;
                output.errorMessage = null;

            } catch (Exception e) {
                output.profileJson  = null;
                output.success      = false;
                output.errorMessage = e.getMessage();
            }
            results.add(output);
        }
        return results;
    }
}
