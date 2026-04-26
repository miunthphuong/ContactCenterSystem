package com.omnichannel.domain.conversation.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;
import java.util.List;

/**
 * Maps the Zalo webhook payload.
 * Reference: https://developers.zalo.me/docs/api/webhook
 */
@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class ZaloWebhookRequest {
    private String appId;
    private List<Event> events;

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Event {
        private String type;
        private Sender sender;
        private Message message;
        private long timestamp;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Sender {
        @JsonProperty("id")
        private String id;
        @JsonProperty("name")
        private String name;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Message {
        private String msgId;
        private String text;
        private String type;
        private Attachment attachment;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Attachment {
        private String type;
        private String url;
    }
}
