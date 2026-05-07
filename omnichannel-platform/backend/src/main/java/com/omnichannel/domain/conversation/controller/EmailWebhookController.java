package com.omnichannel.domain.conversation.controller;

import com.omnichannel.domain.conversation.dto.EmailWebhookRequest;
import com.omnichannel.domain.conversation.service.EmailMessengerService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/v1/webhook")
@RequiredArgsConstructor
public class EmailWebhookController {

    private final EmailMessengerService emailMessengerService;

    /**
     * Receives inbound email via webhook (Mailgun Inbound Parse, SendGrid Inbound Parse, etc.).
     * Configure your email provider to POST to: https://your-domain/api/v1/webhook/email
     */
    @PostMapping("/email")
    public ResponseEntity<String> receive(@RequestBody EmailWebhookRequest request) {
        log.debug("Received email webhook from={}", request.getFrom());
        emailMessengerService.processWebhook(request);
        return ResponseEntity.ok("EVENT_RECEIVED");
    }

    /**
     * Verification endpoint for providers that use GET with a token challenge.
     */
    @GetMapping("/email")
    public ResponseEntity<String> verify(
            @RequestParam(value = "verify_token", required = false) String token,
            @RequestParam(value = "challenge", required = false) String challenge) {
        if (emailMessengerService.verifyToken(token != null ? token : "")) {
            return ResponseEntity.ok(challenge != null ? challenge : "ok");
        }
        return ResponseEntity.status(403).body("Forbidden");
    }
}
