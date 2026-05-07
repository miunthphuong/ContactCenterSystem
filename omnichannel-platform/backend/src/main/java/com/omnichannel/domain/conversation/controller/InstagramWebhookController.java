package com.omnichannel.domain.conversation.controller;

import com.omnichannel.domain.conversation.dto.FacebookWebhookRequest;
import com.omnichannel.domain.conversation.service.InstagramMessengerService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/v1/webhook")
@RequiredArgsConstructor
public class InstagramWebhookController {
    private final InstagramMessengerService instagramMessengerService;

    /**
     * Instagram calls this endpoint to verify the webhook URL.
     */
    @GetMapping("/instagram")
    public ResponseEntity<String> verify(
            @RequestParam("hub.mode") String mode,
            @RequestParam("hub.verify_token") String token,
            @RequestParam("hub.challenge") String challenge) {
        if ("subscribe".equals(mode) && instagramMessengerService.verifyToken(token)) {
            log.info("Instagram webhook verified successfully");
            return ResponseEntity.ok(challenge);
        }
        log.warn("Instagram webhook verification failed: invalid token");
        return ResponseEntity.status(403).body("Forbidden");
    }

    /**
     * Instagram sends incoming DM messages here (same format as Facebook Messenger).
     */
    @PostMapping("/instagram")
    public ResponseEntity<String> receive(@RequestBody FacebookWebhookRequest request) {
        log.debug("Received Instagram webhook: object={}", request.getObject());
        instagramMessengerService.processWebhook(request);
        return ResponseEntity.ok("EVENT_RECEIVED");
    }
}
