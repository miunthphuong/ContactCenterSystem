package com.omnichannel.domain.conversation.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class WebchatWebhookRequest {
    /** Session identifier for the customer browser session */
    private String sessionId;

    /** Channel ID (UUID of the Webchat channel) */
    private String channelId;

    /** Message text from the visitor */
    private String message;

    /** Visitor name (optional) */
    private String visitorName;

    /** Page URL where the widget is embedded (optional) */
    private String pageUrl;
}
