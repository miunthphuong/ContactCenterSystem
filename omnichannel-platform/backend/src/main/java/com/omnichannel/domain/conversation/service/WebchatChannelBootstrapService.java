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
@Order(6)
public class WebchatChannelBootstrapService implements ApplicationRunner {

    private final ChannelRepository channelRepository;

    @Value("${webchat.auto-provision:true}")
    private boolean autoProvision;

    @Value("${webchat.channel-name:Web Chat}")
    private String channelName;

    @Value("${webchat.widget-url:}")
    private String widgetUrl;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!autoProvision) {
            log.info("Webchat auto-provision disabled");
            return;
        }

        // Webchat doesn't need external API keys - auto-create if not exists
        // Use findByType with stream to safely handle multiple results
        boolean hasActiveWebchat = channelRepository.findByType(ChannelType.WEBCHAT).stream()
                .anyMatch(Channel::isActive);
        
        if (hasActiveWebchat) {
            log.info("Webchat channel already exists, skipping auto-provision");
            return;
        }

        Channel channel = Channel.builder()
                .name(isBlank(channelName) ? "Web Chat" : channelName)
                .type(ChannelType.WEBCHAT)
                .active(true)
                .build();

        if (!isBlank(widgetUrl)) channel.setWebhookUrl(widgetUrl);

        channelRepository.save(channel);
        log.info("Webchat channel auto-provisioned");
    }

    private boolean isBlank(String v) { return v == null || v.isBlank(); }
}
