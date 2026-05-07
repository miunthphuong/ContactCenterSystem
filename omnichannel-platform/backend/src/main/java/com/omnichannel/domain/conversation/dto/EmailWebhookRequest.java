package com.omnichannel.domain.conversation.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

/**
 * Generic inbound email webhook payload.
 * Compatible with Mailgun Inbound Parse (JSON mode) and similar services.
 * For SMTP/IMAP polling, use the same DTO via mapping.
 */
@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class EmailWebhookRequest {

    /** Sender email address */
    private String from;

    /** Sender display name */
    private String fromName;

    /** Recipient email address (matched to channel identifier) */
    private String to;

    /** Email subject */
    private String subject;

    /** Plain text body */
    private String bodyText;

    /** HTML body (stripped to text if bodyText is null) */
    private String bodyHtml;

    /** Message-ID header */
    private String messageId;

    /** In-Reply-To header (for threading) */
    private String inReplyTo;
}
