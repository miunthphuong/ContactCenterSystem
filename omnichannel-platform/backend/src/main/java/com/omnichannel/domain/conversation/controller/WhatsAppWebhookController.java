package com.omnichannel.domain.conversation.controller;

import com.omnichannel.domain.conversation.dto.WhatsAppWebhookRequest;
import com.omnichannel.domain.conversation.service.WhatsAppMessengerService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/v1/webhook")
@RequiredArgsConstructor
public class WhatsAppWebhookController {

    private final WhatsAppMessengerService whatsAppMessengerService;

    /**
     * WhatsApp Cloud API calls this to verify the webhook URL.
     */
    @GetMapping("/whatsapp")
    public ResponseEntity<String> verify(
            @RequestParam("hub.mode") String mode,
            @RequestParam("hub.verify_token") String token,
            @RequestParam("hub.challenge") String challenge) {

        if ("subscribe".equals(mode) && whatsAppMessengerService.verifyToken(token)) {
            log.info("WhatsApp webhook verified successfully");
            return ResponseEntity.ok(challenge);
        }
        log.warn("WhatsApp webhook verification failed: invalid token");
        return ResponseEntity.status(403).body("Forbidden");
    }

    /**
     * WhatsApp Cloud API sends incoming messages here.
     */
    @PostMapping("/whatsapp")
    public ResponseEntity<String> receive(@RequestBody WhatsAppWebhookRequest request) {
        log.debug("Received WhatsApp webhook: object={}", request.getObject());
        whatsAppMessengerService.processWebhook(request);
        return ResponseEntity.ok("EVENT_RECEIVED");
    }
}
