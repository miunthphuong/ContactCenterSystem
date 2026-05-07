package com.omnichannel.domain.conversation.service;

import com.omnichannel.domain.conversation.entity.Channel;
import com.omnichannel.domain.conversation.entity.ChannelType;
import com.omnichannel.domain.conversation.repository.ChannelRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
@Order(4)
public class ZaloChannelBootstrapService implements ApplicationRunner {

    private final ChannelRepository channelRepository;

    @Value("${zalo.auto-provision:false}")
    private boolean autoProvision;

    @Value("${zalo.channel-name:Zalo OA}")
    private String channelName;

    @Value("${zalo.app-id:}")
    private String appId;

    @Value("${zalo.access-token:}")
    private String accessToken;

    @Value("${zalo.webhook-url:}")
    private String webhookUrl;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!autoProvision) {
            log.info("Zalo auto-provision disabled");
            return;
        }
        if (isBlank(appId) || isBlank(accessToken)) {
            log.info("Skip Zalo auto-provision: app-id or access-token is empty");
            return;
        }

        // Use findByType with stream to safely handle multiple results
        boolean hasActiveZalo = channelRepository.findByType(ChannelType.ZALO_OA).stream()
                .anyMatch(Channel::isActive);
        
        if (hasActiveZalo) {
            log.info("Zalo channel already exists, skipping auto-provision");
            return;
        }

        Channel channel = Channel.builder()
                .name(isBlank(channelName) ? "Zalo OA" : channelName)
                .type(ChannelType.ZALO_OA)
                .active(true)
                .build();

        channel.setPageId(appId);       // appId stored in pageId field
        channel.setAccessToken(accessToken);
        if (!isBlank(webhookUrl)) channel.setWebhookUrl(webhookUrl);

        channelRepository.save(channel);
        log.info("Zalo OA channel is ready with appId={}", appId);
    }

    private boolean isBlank(String v) { return v == null || v.isBlank(); }
}
