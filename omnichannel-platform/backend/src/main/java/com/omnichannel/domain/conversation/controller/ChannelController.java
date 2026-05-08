package com.omnichannel.domain.conversation.controller;

import com.omnichannel.domain.conversation.dto.ChannelDto;
import com.omnichannel.domain.conversation.dto.CreateChannelRequest;
import com.omnichannel.domain.conversation.entity.Channel;
import com.omnichannel.domain.conversation.repository.ChannelRepository;
import com.omnichannel.shared.dto.ApiResponse;
import com.omnichannel.shared.exception.ResourceNotFoundException;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/v1/channels")
@RequiredArgsConstructor
public class ChannelController {

    private final ChannelRepository channelRepository;

    @GetMapping
    public ResponseEntity<ApiResponse<List<ChannelDto>>> getAll() {
        List<ChannelDto> channels = channelRepository.findByDeletedFalse().stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
        return ResponseEntity.ok(ApiResponse.ok(channels));
    }

    @PostMapping
    @PreAuthorize("@authorizationService.can(authentication, 'SETTINGS', 'CREATE')")
    public ResponseEntity<ApiResponse<ChannelDto>> create(@Valid @RequestBody CreateChannelRequest request) {
        Channel channel = Channel.builder()
                .name(request.name())
                .type(request.type())
                .pageId(request.pageId())
                .accountId(request.accountId())
                .identifier(request.identifier())
                .accessToken(request.accessToken())
                .webhookUrl(request.webhookUrl())
                .config(request.config())
                .active(true)
                .build();
        channel = channelRepository.save(channel);
        return ResponseEntity.ok(ApiResponse.ok("Channel created", mapToDto(channel)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("@authorizationService.can(authentication, 'SETTINGS', 'UPDATE')")
    public ResponseEntity<ApiResponse<ChannelDto>> update(
            @PathVariable UUID id, @RequestBody CreateChannelRequest request) {
        Channel channel = channelRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Channel not found: " + id));
        if (request.name() != null) channel.setName(request.name());
        if (request.pageId() != null) channel.setPageId(request.pageId());
        if (request.accountId() != null) channel.setAccountId(request.accountId());
        if (request.identifier() != null) channel.setIdentifier(request.identifier());
        if (request.accessToken() != null) channel.setAccessToken(request.accessToken());
        if (request.webhookUrl() != null) channel.setWebhookUrl(request.webhookUrl());
        if (request.config() != null) channel.setConfig(request.config());
        channel = channelRepository.save(channel);
        return ResponseEntity.ok(ApiResponse.ok("Channel updated", mapToDto(channel)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("@authorizationService.can(authentication, 'SETTINGS', 'DELETE')")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        Channel channel = channelRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Channel not found: " + id));
        channel.setDeleted(true);
        channelRepository.save(channel);
        return ResponseEntity.ok(ApiResponse.ok("Channel deleted", null));
    }

    @PutMapping("/{id}/toggle")
    @PreAuthorize("@authorizationService.can(authentication, 'SETTINGS', 'UPDATE')")
    public ResponseEntity<ApiResponse<ChannelDto>> toggle(@PathVariable UUID id) {
        Channel channel = channelRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Channel not found: " + id));
        channel.setActive(!channel.isActive());
        channel = channelRepository.save(channel);
        return ResponseEntity.ok(ApiResponse.ok("Channel toggled", mapToDto(channel)));
    }

    private ChannelDto mapToDto(Channel c) {
        return new ChannelDto(
                c.getId(), c.getName(), c.getType(), c.getPageId(),
                c.getAccountId(), c.getIdentifier(), c.getWebhookUrl(),
                c.isActive(), c.getConfig(), c.getCreatedAt()
        );
    }
}
