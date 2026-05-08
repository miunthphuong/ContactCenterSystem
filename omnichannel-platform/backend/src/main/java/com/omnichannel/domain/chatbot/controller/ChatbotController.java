package com.omnichannel.domain.chatbot.controller;

import com.omnichannel.domain.chatbot.dto.ChatbotConfigDto;
import com.omnichannel.domain.chatbot.dto.AskChatbotRequest;
import com.omnichannel.domain.chatbot.dto.AskChatbotResponse;
import com.omnichannel.domain.chatbot.dto.UpdateChatbotConfigRequest;
import com.omnichannel.domain.chatbot.service.ChatbotService;
import com.omnichannel.shared.dto.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/v1/chatbot")
@RequiredArgsConstructor
public class ChatbotController {

    private final ChatbotService chatbotService;

    @GetMapping("/settings")
    public ResponseEntity<ApiResponse<ChatbotConfigDto>> getSettings() {
        return ResponseEntity.ok(ApiResponse.ok(chatbotService.getConfig()));
    }

    @PutMapping("/settings")
    @PreAuthorize("@authorizationService.can(authentication, 'SETTINGS', 'UPDATE')")
    public ResponseEntity<ApiResponse<ChatbotConfigDto>> updateSettings(
            @RequestBody UpdateChatbotConfigRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Chatbot settings updated", chatbotService.updateConfig(request)));
    }

    @PostMapping("/ask")
    @PreAuthorize("@authorizationService.can(authentication, 'KNOWLEDGE', 'VIEW')")
    public ResponseEntity<ApiResponse<AskChatbotResponse>> askChatbot(@Valid @RequestBody AskChatbotRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(chatbotService.askWithKnowledge(request.question())));
    }
}
