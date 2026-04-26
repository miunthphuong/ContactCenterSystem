package com.omnichannel.domain.conversation.controller;

import com.omnichannel.domain.conversation.dto.ZaloWebhookRequest;
import com.omnichannel.domain.conversation.service.ZaloMessengerService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/v1/webhook")
@RequiredArgsConstructor
public class ZaloWebhookController {
    private final ZaloMessengerService zaloMessengerService;

    /**
     * Zalo calls this to verify the webhook URL.
     */
    @GetMapping("/zalo")
    public ResponseEntity<String> verify(
            @RequestParam("verify_token") String token,
            @RequestParam("challenge") String challenge) {
        if (zaloMessengerService.verifyToken(token)) {
            log.info("Zalo webhook verified successfully");
            return ResponseEntity.ok(challenge);
        }
        log.warn("Zalo webhook verification failed: invalid token");
        return ResponseEntity.status(403).body("Forbidden");
    }

    /**
     * Zalo sends incoming messages here.
     */
    @PostMapping("/zalo")
    public ResponseEntity<String> receive(@RequestBody ZaloWebhookRequest request) {
        log.debug("Received Zalo webhook: appId={}", request.getAppId());
        zaloMessengerService.processWebhook(request);
        return ResponseEntity.ok("EVENT_RECEIVED");
    }
}
