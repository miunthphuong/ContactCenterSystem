package com.omnichannel.domain.conversation.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

import java.util.List;

/**
 * Maps the WhatsApp Cloud API webhook payload.
 * Reference: https://developers.facebook.com/docs/whatsapp/cloud-api/webhooks/payload-examples
 */
@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class WhatsAppWebhookRequest {

    private String object;
    private List<Entry> entry;

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Entry {
        private String id;
        private List<Change> changes;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Change {
        private String field;
        private Value value;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Value {
        @JsonProperty("messaging_product")
        private String messagingProduct;

        private Metadata metadata;
        private List<Contact> contacts;
        private List<Message> messages;
        private List<Status> statuses;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Metadata {
        @JsonProperty("display_phone_number")
        private String displayPhoneNumber;

        @JsonProperty("phone_number_id")
        private String phoneNumberId;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Contact {
        private Profile profile;

        @JsonProperty("wa_id")
        private String waId;

        @Data
        @JsonIgnoreProperties(ignoreUnknown = true)
        public static class Profile {
            private String name;
        }
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Message {
        private String from;
        private String id;
        private String timestamp;
        private String type;
        private TextBody text;
        private ImageBody image;
        private AudioBody audio;
        private DocumentBody document;

        @Data
        @JsonIgnoreProperties(ignoreUnknown = true)
        public static class TextBody {
            private String body;
        }

        @Data
        @JsonIgnoreProperties(ignoreUnknown = true)
        public static class ImageBody {
            private String id;
            private String caption;
            @JsonProperty("mime_type")
            private String mimeType;
        }

        @Data
        @JsonIgnoreProperties(ignoreUnknown = true)
        public static class AudioBody {
            private String id;
            @JsonProperty("mime_type")
            private String mimeType;
        }

        @Data
        @JsonIgnoreProperties(ignoreUnknown = true)
        public static class DocumentBody {
            private String id;
            private String filename;
            private String caption;
            @JsonProperty("mime_type")
            private String mimeType;
        }
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Status {
        private String id;
        private String status;
        private String timestamp;
        @JsonProperty("recipient_id")
        private String recipientId;
    }
}
