package com.omnichannel.domain.conversation.controller;

import com.omnichannel.domain.conversation.dto.TelegramWebhookRequest;
import com.omnichannel.domain.conversation.service.TelegramMessengerService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/v1/webhook")
@RequiredArgsConstructor
public class TelegramWebhookController {

    private final TelegramMessengerService telegramMessengerService;

    /**
     * Telegram Bot API sends updates to this endpoint.
     * The bot token is embedded in the URL path for routing to the correct channel.
     * Configure via: POST https://api.telegram.org/bot{TOKEN}/setWebhook?url=https://your-domain/api/v1/webhook/telegram/{TOKEN}
     */
    @PostMapping("/telegram/{botToken}")
    public ResponseEntity<String> receive(
            @PathVariable String botToken,
            @RequestBody TelegramWebhookRequest request) {
        log.debug("Received Telegram webhook: updateId={}", request.getUpdateId());
        telegramMessengerService.processWebhook(botToken, request);
        return ResponseEntity.ok("ok");
    }

    /**
     * Health check / manual verification.
     */
    @GetMapping("/telegram/{botToken}")
    public ResponseEntity<String> verify(
            @PathVariable String botToken,
            @RequestParam(value = "verify_token", required = false) String token) {
        if (telegramMessengerService.verifyToken(token != null ? token : botToken)) {
            return ResponseEntity.ok("Telegram webhook active");
        }
        return ResponseEntity.status(403).body("Forbidden");
    }
}
