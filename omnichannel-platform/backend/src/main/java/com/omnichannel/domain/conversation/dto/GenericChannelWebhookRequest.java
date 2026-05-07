package com.omnichannel.domain.conversation.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

/**
 * Generic webhook payload for channels that don't have a custom webhook format.
 * Used for TikTok, Shopee, Lazada, Tiki, YouTube, Google Business, and Call channels.
 * External adapters (webhook proxies or batch importers) can map native formats to this.
 */
@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class GenericChannelWebhookRequest {

    /** Channel type enum name: TIKTOK, SHOPEE, LAZADA, TIKI, YOUTUBE, GOOGLE_BUSINESS, CALL */
    private String channelType;

    /** Platform-specific sender ID */
    private String senderId;

    /** Optional sender display name */
    private String senderName;

    /** Optional page/account identifier to route to the right channel */
    private String pageId;

    /** Message text */
    private String message;

    /** Optional: verify token for webhook validation */
    private String verifyToken;
}
