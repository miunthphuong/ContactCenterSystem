package com.omnichannel.domain.conversation.controller;

import com.omnichannel.domain.conversation.dto.GenericChannelWebhookRequest;
import com.omnichannel.domain.conversation.dto.MessageDto;
import com.omnichannel.domain.conversation.entity.ChannelType;
import com.omnichannel.domain.conversation.service.GenericChannelMessengerService;
import com.omnichannel.shared.dto.ApiResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Set;

/**
 * Handles webhooks for channels without a dedicated controller:
 * TikTok, Shopee, Lazada, Tiki, YouTube, Google Business, Call.
 *
 * Each uses the path /v1/webhook/{channel-name} where channel-name is lowercase,
 * e.g. /v1/webhook/tiktok, /v1/webhook/shopee, /v1/webhook/call
 */
@Slf4j
@RestController
@RequestMapping("/v1/webhook")
@RequiredArgsConstructor
public class GenericChannelWebhookController {

    private final GenericChannelMessengerService genericChannelMessengerService;

    @Value("${generic-channel.verify-token:omnichannel-verify-token}")
    private String verifyToken;

    private static final Set<String> SUPPORTED = Set.of(
            "tiktok", "shopee", "lazada", "tiki", "youtube", "google_business", "call", "sms_generic"
    );

    private static final Map<String, String> CHANNEL_SUBJECTS = Map.of(
            "tiktok", "TikTok",
            "shopee", "Shopee Chat",
            "lazada", "Lazada Chat",
            "tiki", "Tiki Chat",
            "youtube", "YouTube Comment",
            "google_business", "Google Business",
            "call", "Phone Call",
            "sms_generic", "SMS"
    );

    @GetMapping("/{channel}")
    public ResponseEntity<String> verify(
            @PathVariable String channel,
            @RequestParam(value = "verify_token", required = false, defaultValue = "") String token,
            @RequestParam(value = "challenge", required = false, defaultValue = "ok") String challenge) {

        if (!SUPPORTED.contains(channel.toLowerCase())) {
            return ResponseEntity.notFound().build();
        }
        if (verifyToken.equals(token)) {
            log.info("Generic channel webhook verified: {}", channel);
            return ResponseEntity.ok(challenge);
        }
        return ResponseEntity.status(403).body("Forbidden");
    }

    @PostMapping("/{channel}")
    public ResponseEntity<ApiResponse<MessageDto>> receive(
            @PathVariable String channel,
            @RequestBody GenericChannelWebhookRequest request) {

        String channelLower = channel.toLowerCase();
        if (!SUPPORTED.contains(channelLower)) {
            return ResponseEntity.notFound().build();
        }

        // Derive ChannelType from path
        ChannelType channelType;
        String source;
        try {
            channelType = ChannelType.valueOf(channelLower.toUpperCase());
            source = channelLower.toUpperCase();
        } catch (IllegalArgumentException e) {
            // Handle special cases (e.g. "google_business" -> GOOGLE_BUSINESS already handled above)
            log.warn("Unknown channel path: {}", channel);
            return ResponseEntity.badRequest().body(ApiResponse.<MessageDto>error("Unknown channel: " + channel));
        }

        String subject = CHANNEL_SUBJECTS.getOrDefault(channelLower, channel);

        log.debug("Received {} webhook from senderId={}", channelType, request.getSenderId());

        MessageDto dto = genericChannelMessengerService.handleIncomingMessage(
                channelType,
                request.getSenderId(),
                request.getSenderName(),
                source,
                subject,
                request.getMessage(),
                request.getPageId()
        );

        if (dto == null) {
            return ResponseEntity.ok(ApiResponse.<MessageDto>ok("No active channel found or empty message", null));
        }
        return ResponseEntity.ok(ApiResponse.ok("EVENT_RECEIVED", dto));
    }
}
