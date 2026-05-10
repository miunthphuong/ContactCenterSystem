package com.omnichannel.domain.system.dto;

import java.util.List;

public record DataSeedRequest(
        List<String> domains,
        String businessDomain,
        int customerCount,      // 1-100
        int conversationCount,  // 1-200
        int ticketCount,        // 1-50
        int campaignCount,      // 1-20
        int knowledgeCount,     // 1-20
        int surveyCount,        // 1-50
        int userCount,          // 1-20
        int loyaltyCount        // 1-50 (number of vouchers)
) {}
