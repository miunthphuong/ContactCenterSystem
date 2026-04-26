package com.omnichannel.domain.conversation.controller;

import com.omnichannel.domain.conversation.dto.FacebookWebhookRequest;
import com.omnichannel.domain.conversation.service.FacebookMessengerService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/v1/webhook")
@RequiredArgsConstructor
public class FacebookWebhookController {

    private final FacebookMessengerService facebookMessengerService;

    /**
     * Facebook calls this endpoint to verify the webhook URL.
     * Returns hub.challenge if the verify token matches.
     */
    @GetMapping("/facebook")
    public ResponseEntity<String> verify(
            @RequestParam("hub.mode") String mode,
            @RequestParam("hub.verify_token") String token,
            @RequestParam("hub.challenge") String challenge) {

        if ("subscribe".equals(mode) && facebookMessengerService.verifyToken(token)) {
            log.info("Facebook webhook verified successfully");
            return ResponseEntity.ok(challenge);
        }
        log.warn("Facebook webhook verification failed: invalid token");
        return ResponseEntity.status(403).body("Forbidden");
    }

    /**
     * Facebook sends incoming messages here.
     * Must respond with 200 quickly; processing is synchronous but lightweight.
     */
    @PostMapping("/facebook")
    public ResponseEntity<String> receive(@RequestBody FacebookWebhookRequest request) {
        log.debug("Received Facebook webhook: object={}", request.getObject());
        facebookMessengerService.processWebhook(request);
        return ResponseEntity.ok("EVENT_RECEIVED");
    }
}
