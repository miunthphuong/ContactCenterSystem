package com.omnichannel.domain.conversation.controller;

import com.omnichannel.domain.conversation.dto.MessageDto;
import com.omnichannel.domain.conversation.dto.WebchatWebhookRequest;
import com.omnichannel.domain.conversation.service.WebchatMessengerService;
import com.omnichannel.shared.dto.ApiResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/v1/webchat")
@RequiredArgsConstructor
public class WebchatController {

    private final WebchatMessengerService webchatMessengerService;

    /**
     * Visitor sends a message via web chat widget.
     * Returns the saved message plus botReply if chatbot is active.
     */
    @PostMapping("/message")
    public ResponseEntity<ApiResponse<MessageDto>> sendMessage(@RequestBody WebchatWebhookRequest request) {
        log.debug("Webchat message from sessionId={}", request.getSessionId());
        MessageDto dto = webchatMessengerService.processIncoming(request);
        return ResponseEntity.ok(ApiResponse.ok("Message received", dto));
    }

    /**
     * Health check for the webchat endpoint (used by widget on load).
     */
    @GetMapping("/status")
    public ResponseEntity<ApiResponse<String>> status() {
        return ResponseEntity.ok(ApiResponse.ok("Webchat active"));
    }
}
