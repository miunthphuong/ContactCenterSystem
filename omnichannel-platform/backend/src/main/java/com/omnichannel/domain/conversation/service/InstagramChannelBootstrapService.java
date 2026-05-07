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
@Order(3)
public class InstagramChannelBootstrapService implements ApplicationRunner {

    private final ChannelRepository channelRepository;

    @Value("${instagram.auto-provision:false}")
    private boolean autoProvision;

    @Value("${instagram.channel-name:Instagram Direct}")
    private String channelName;

    @Value("${instagram.page-id:}")
    private String pageId;

    @Value("${instagram.access-token:}")
    private String accessToken;

    @Value("${instagram.webhook-url:}")
    private String webhookUrl;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!autoProvision) {
            log.info("Instagram auto-provision disabled");
            return;
        }
        if (isBlank(pageId) || isBlank(accessToken)) {
            log.info("Skip Instagram auto-provision: page-id or access-token is empty");
            return;
        }

        // Use findByType with stream to safely handle multiple results
        boolean hasActiveInstagram = channelRepository.findByType(ChannelType.INSTAGRAM).stream()
                .anyMatch(Channel::isActive);
        
        if (hasActiveInstagram) {
            log.info("Instagram channel already exists, skipping auto-provision");
            return;
        }

        Channel channel = Channel.builder()
                .name(isBlank(channelName) ? "Instagram Direct" : channelName)
                .type(ChannelType.INSTAGRAM)
                .active(true)
                .build();

        channel.setPageId(pageId);
        channel.setAccessToken(accessToken);
        if (!isBlank(webhookUrl)) channel.setWebhookUrl(webhookUrl);

        channelRepository.save(channel);
        log.info("Instagram channel is ready with pageId={}", pageId);
    }

    private boolean isBlank(String v) { return v == null || v.isBlank(); }
}
