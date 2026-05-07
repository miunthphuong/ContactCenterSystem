package com.omnichannel.domain.conversation.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

/**
 * Generic inbound SMS webhook payload.
 * Compatible with Twilio and other SMS providers.
 * Twilio sends form parameters: From, To, Body — map those here.
 */
@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class SmsWebhookRequest {

    /** Sender phone number (e.g. +84901234567) */
    private String from;

    /** Recipient phone number (matched to channel identifier) */
    private String to;

    /** SMS body text */
    private String body;

    /** Provider message SID (e.g. Twilio MessageSid) */
    private String messageSid;
}
