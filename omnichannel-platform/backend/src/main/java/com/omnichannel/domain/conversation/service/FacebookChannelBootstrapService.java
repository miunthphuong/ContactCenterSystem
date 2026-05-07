package com.omnichannel.domain.conversation.service;

import com.omnichannel.domain.conversation.entity.Channel;
import com.omnichannel.domain.conversation.entity.ChannelType;
import com.omnichannel.domain.conversation.repository.ChannelRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class FacebookChannelBootstrapService implements ApplicationRunner {

    private final ChannelRepository channelRepository;

    @Value("${facebook.auto-provision:false}")
    private boolean autoProvision;

    @Value("${facebook.channel-name:Facebook Messenger}")
    private String channelName;

    @Value("${facebook.page-id:}")
    private String pageId;

    @Value("${facebook.access-token:}")
    private String accessToken;

    @Value("${facebook.webhook-url:}")
    private String webhookUrl;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!autoProvision) {
            log.info("Facebook auto-provision disabled");
            return;
        }

        if (isBlank(pageId) || isBlank(accessToken)) {
            log.info("Skip Facebook auto-provision: page-id or access-token is empty");
            return;
        }

        // Use findByType with stream to safely handle multiple results
        boolean hasActiveFacebook = channelRepository.findByType(ChannelType.FACEBOOK_MESSENGER).stream()
                .anyMatch(Channel::isActive);
        
        if (hasActiveFacebook) {
            log.info("Facebook channel already exists, skipping auto-provision");
            return;
        }

        Channel channel = Channel.builder()
                .name(isBlank(channelName) ? "Facebook Messenger" : channelName)
                .type(ChannelType.FACEBOOK_MESSENGER)
                .active(true)
                .build();

        channel.setPageId(pageId);
        channel.setAccessToken(accessToken);

        if (!isBlank(webhookUrl)) {
            channel.setWebhookUrl(webhookUrl);
        }

        channelRepository.save(channel);
        log.info("Facebook Messenger channel is ready with pageId={}", pageId);
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
