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
public class WhatsAppChannelBootstrapService implements ApplicationRunner {

    private final ChannelRepository channelRepository;

    @Value("${whatsapp.auto-provision:true}")
    private boolean autoProvision;

    @Value("${whatsapp.channel-name:WhatsApp Business Cloud}")
    private String channelName;

    @Value("${whatsapp.phone-number-id:}")
    private String phoneNumberId;

    @Value("${whatsapp.access-token:}")
    private String accessToken;

    @Value("${whatsapp.webhook-url:}")
    private String webhookUrl;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!autoProvision) {
            log.info("WhatsApp auto-provision disabled");
            return;
        }

        if (isBlank(phoneNumberId) || isBlank(accessToken)) {
            log.info("Skip WhatsApp auto-provision: phone-number-id or access-token is empty");
            return;
        }

        // Use findByType with stream to safely handle multiple results
        boolean hasActiveWhatsApp = channelRepository.findByType(ChannelType.WHATSAPP).stream()
                .anyMatch(Channel::isActive);
        
        if (hasActiveWhatsApp) {
            log.info("WhatsApp channel already exists, skipping auto-provision");
            return;
        }

        Channel channel = Channel.builder()
                .name(isBlank(channelName) ? "WhatsApp Business Cloud" : channelName)
                .type(ChannelType.WHATSAPP)
                .active(true)
                .build();

        channel.setPageId(phoneNumberId);
        channel.setAccessToken(accessToken);

        if (!isBlank(webhookUrl)) {
            channel.setWebhookUrl(webhookUrl);
        }

        channelRepository.save(channel);
        log.info("WhatsApp channel is ready with phoneNumberId={}", phoneNumberId);
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
