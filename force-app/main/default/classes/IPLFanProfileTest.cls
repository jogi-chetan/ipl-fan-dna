/**
 * IPLFanProfileTest
 * Apex test class covering IPLCreateFanProfile, IPLGetFanProfile,
 * and IPLRecommendContent invocable actions.
 */
@IsTest
private class IPLFanProfileTest {

    // ─── CreateFanProfile ─────────────────────────────────────────────────────

    @IsTest
    static void testCreateProfile_success() {
        IPLCreateFanProfile.InputParams input = new IPLCreateFanProfile.InputParams();
        input.sessionId         = 'test-session-001';
        input.personaType       = 'superfan';
        input.personaTitle      = 'The Superfan';
        input.personaDescription = 'Watches every match and knows every stat.';
        input.favoriteTeam      = 'Chennai Super Kings';
        input.favoritePlayers   = '["MS Dhoni","Ravindra Jadeja"]';
        input.fandomStyle       = 'All-In';

        Test.startTest();
        List<IPLCreateFanProfile.OutputParams> results =
            IPLCreateFanProfile.createProfile(new List<IPLCreateFanProfile.InputParams>{ input });
        Test.stopTest();

        System.assertEquals(1, results.size(), 'Expected one result');
        System.assert(results[0].success, 'Expected success=true');
        System.assertNotEquals(null, results[0].profileId, 'Expected a profile ID');

        Fan_Profile__c saved = [SELECT Persona_Type__c, Favorite_Team__c FROM Fan_Profile__c WHERE Id = :results[0].profileId];
        System.assertEquals('superfan', saved.Persona_Type__c);
        System.assertEquals('Chennai Super Kings', saved.Favorite_Team__c);
    }

    @IsTest
    static void testCreateProfile_upsertIdempotent() {
        // Pre-insert the record directly so it exists before the invocable runs
        Fan_Profile__c existing = new Fan_Profile__c(
            Session_Id__c   = 'test-session-upsert',
            Persona_Type__c = 'statsNerd'
        );
        insert existing;

        // Second call via invocable should update the existing record, not create a duplicate
        IPLCreateFanProfile.InputParams input = new IPLCreateFanProfile.InputParams();
        input.sessionId   = 'test-session-upsert';
        input.personaType = 'superfan';
        input.personaTitle = 'The Superfan';
        input.favoriteTeam = 'Mumbai Indians';

        Test.startTest();
        List<IPLCreateFanProfile.OutputParams> results =
            IPLCreateFanProfile.createProfile(new List<IPLCreateFanProfile.InputParams>{ input });
        Test.stopTest();

        System.assert(results[0].success, 'Upsert over existing record should succeed. Error: ' + results[0].errorMessage);
        Integer count = [SELECT COUNT() FROM Fan_Profile__c WHERE Session_Id__c = 'test-session-upsert'];
        System.assertEquals(1, count, 'Upsert should not create a duplicate record');
        Fan_Profile__c updated = [SELECT Persona_Type__c FROM Fan_Profile__c WHERE Session_Id__c = 'test-session-upsert'];
        System.assertEquals('superfan', updated.Persona_Type__c, 'Persona should be updated to superfan');
    }

    // ─── GetFanProfile ────────────────────────────────────────────────────────

    @IsTest
    static void testGetProfile_success() {
        Fan_Profile__c profile = new Fan_Profile__c(
            Session_Id__c       = 'test-get-001',
            Persona_Type__c     = 'playerLoyalist',
            Persona_Title__c    = 'The Player Loyalist',
            Favorite_Team__c    = 'Mumbai Indians',
            Fandom_Style__c     = 'Player-Driven'
        );
        insert profile;

        IPLGetFanProfile.InputParams input = new IPLGetFanProfile.InputParams();
        input.profileId = profile.Id;

        Test.startTest();
        List<IPLGetFanProfile.OutputParams> results =
            IPLGetFanProfile.getProfile(new List<IPLGetFanProfile.InputParams>{ input });
        Test.stopTest();

        System.assert(results[0].success);
        System.assertNotEquals(null, results[0].profileJson);

        Map<String, Object> parsed = (Map<String, Object>) JSON.deserializeUntyped(results[0].profileJson);
        System.assertEquals('playerLoyalist', parsed.get('personaType'));
        System.assertEquals('Mumbai Indians', parsed.get('favoriteTeam'));
    }

    @IsTest
    static void testGetProfile_notFound() {
        IPLGetFanProfile.InputParams input = new IPLGetFanProfile.InputParams();
        input.profileId = 'a00000000000000AAA'; // non-existent ID

        Test.startTest();
        List<IPLGetFanProfile.OutputParams> results =
            IPLGetFanProfile.getProfile(new List<IPLGetFanProfile.InputParams>{ input });
        Test.stopTest();

        System.assert(!results[0].success, 'Expected failure for non-existent ID');
        System.assertNotEquals(null, results[0].errorMessage);
    }

    // ─── RecommendContent ─────────────────────────────────────────────────────

    @IsTest
    static void testRecommend_allPersonas() {
        List<String> personas = new List<String>{
            'superfan', 'statsNerd', 'atmosphereLover',
            'playerLoyalist', 'weekendCasual', 'risingFan'
        };

        List<IPLRecommendContent.InputParams> inputs = new List<IPLRecommendContent.InputParams>();
        for (String persona : personas) {
            IPLRecommendContent.InputParams input = new IPLRecommendContent.InputParams();
            input.personaType  = persona;
            input.favoriteTeam = 'Mumbai Indians';
            inputs.add(input);
        }

        Test.startTest();
        List<IPLRecommendContent.OutputParams> allResults = IPLRecommendContent.recommend(inputs);
        Test.stopTest();

        System.assertEquals(personas.size(), allResults.size(), 'Expected one result per persona');
        for (Integer i = 0; i < allResults.size(); i++) {
            IPLRecommendContent.OutputParams result = allResults[i];
            String persona = personas[i];
            System.assert(result.success, 'Expected success for persona: ' + persona);
            Map<String, Object> reco = (Map<String, Object>) JSON.deserializeUntyped(result.recommendationsJson);
            System.assert(reco.containsKey('clips'),         'Missing clips for: ' + persona);
            System.assert(reco.containsKey('merch'),         'Missing merch for: ' + persona);
            System.assert(reco.containsKey('upcomingMatch'), 'Missing match for: ' + persona);
        }
    }

    @IsTest
    static void testRecommend_unknownPersonaFallsBack() {
        IPLRecommendContent.InputParams input = new IPLRecommendContent.InputParams();
        input.personaType  = 'unknownPersona';
        input.favoriteTeam = 'Rajasthan Royals';

        Test.startTest();
        List<IPLRecommendContent.OutputParams> results =
            IPLRecommendContent.recommend(new List<IPLRecommendContent.InputParams>{ input });
        Test.stopTest();

        System.assert(results[0].success, 'Unknown persona should fall back gracefully');
        System.assertNotEquals(null, results[0].recommendationsJson);
    }

    @IsTest
    static void testRecommend_noTeamUsesIPLFallback() {
        IPLRecommendContent.InputParams input = new IPLRecommendContent.InputParams();
        input.personaType  = 'weekendCasual';
        input.favoriteTeam = null;

        Test.startTest();
        List<IPLRecommendContent.OutputParams> results =
            IPLRecommendContent.recommend(new List<IPLRecommendContent.InputParams>{ input });
        Test.stopTest();

        System.assert(results[0].success);
        Map<String, Object> reco = (Map<String, Object>) JSON.deserializeUntyped(results[0].recommendationsJson);
        List<Object> merch = (List<Object>) reco.get('merch');
        System.assert(!merch.isEmpty(), 'Merch should not be empty without a team');
    }
}
