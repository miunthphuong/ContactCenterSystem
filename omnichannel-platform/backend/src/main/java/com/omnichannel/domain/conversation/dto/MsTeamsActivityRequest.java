package com.omnichannel.domain.conversation.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

/**
 * Maps the Microsoft Bot Framework Activity payload sent by MS Teams.
 * Reference: https://learn.microsoft.com/en-us/azure/bot-service/rest-api/bot-framework-rest-connector-api-reference
 */
@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class MsTeamsActivityRequest {

    /** Activity type: "message", "conversationUpdate", "typing", etc. */
    private String type;

    /** Unique activity ID */
    private String id;

    private String timestamp;

    /** The Bot Framework service URL to reply to */
    @JsonProperty("serviceUrl")
    private String serviceUrl;

    /** Channel identifier, should be "msteams" */
    @JsonProperty("channelId")
    private String channelId;

    /** The sender (user) */
    private ChannelAccount from;

    /** The conversation reference */
    private ConversationAccount conversation;

    /** The bot recipient */
    private ChannelAccount recipient;

    /** Plain text of the message */
    private String text;

    /** Optional locale */
    private String locale;

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class ChannelAccount {
        private String id;
        private String name;

        @JsonProperty("aadObjectId")
        private String aadObjectId;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class ConversationAccount {
        private String id;
        private String name;

        @JsonProperty("isGroup")
        private Boolean isGroup;

        @JsonProperty("tenantId")
        private String tenantId;
    }
}
