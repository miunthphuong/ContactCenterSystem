package com.omnichannel.domain.conversation.controller;

import com.omnichannel.domain.conversation.dto.MsTeamsActivityRequest;
import com.omnichannel.domain.conversation.service.MsTeamsMessengerService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * Receives Bot Framework Activity events from Microsoft Teams.
 *
 * <p>MS Teams posts all events (messages, conversationUpdate, etc.) to this endpoint.
 * The endpoint must be registered as the messaging endpoint in Azure Bot Service.
 *
 * <p>Webhook URL: /api/v1/webhook/msteams
 */
@Slf4j
@RestController
@RequestMapping("/v1/webhook")
@RequiredArgsConstructor
public class MsTeamsWebhookController {

    private final MsTeamsMessengerService msTeamsMessengerService;

    /**
     * Receives Activity events from the Bot Framework / MS Teams.
     * Returns HTTP 200 immediately (Bot Framework requires a quick ACK).
     */
    @PostMapping("/msteams")
    public ResponseEntity<Void> receive(@RequestBody MsTeamsActivityRequest activity) {
        log.debug("Received MS Teams activity: type={}, from={}", activity.getType(),
                activity.getFrom() != null ? activity.getFrom().getId() : "null");
        try {
            msTeamsMessengerService.processActivity(activity);
        } catch (Exception e) {
            // Log and absorb — Bot Framework must always receive 200
            log.error("Error processing MS Teams activity: {}", e.getMessage(), e);
        }
        return ResponseEntity.ok().build();
    }
}
