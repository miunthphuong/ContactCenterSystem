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
import org.springframework.web.client.RestTemplate;

import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
@Order(5)
public class TelegramChannelBootstrapService implements ApplicationRunner {

    private final ChannelRepository channelRepository;
    private final RestTemplate restTemplate;

    @Value("${telegram.auto-provision:false}")
    private boolean autoProvision;

    @Value("${telegram.channel-name:Telegram Bot}")
    private String channelName;

    @Value("${telegram.bot-token:}")
    private String botToken;

    @Value("${telegram.webhook-url:}")
    private String webhookUrl;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!autoProvision) {
            log.info("Telegram auto-provision disabled");
            return;
        }
        if (isBlank(botToken)) {
            log.info("Skip Telegram auto-provision: bot-token is empty");
            return;
        }

        // Use findByType with stream to safely handle multiple results
        boolean hasActiveTelegram = channelRepository.findByType(ChannelType.TELEGRAM).stream()
                .anyMatch(Channel::isActive);
        
        if (hasActiveTelegram) {
            log.info("Telegram channel already exists, skipping auto-provision");
            return;
        }

        Channel channel = Channel.builder()
                .name(isBlank(channelName) ? "Telegram Bot" : channelName)
                .type(ChannelType.TELEGRAM)
                .active(true)
                .build();

        channel.setAccessToken(botToken);   // Bot token stored in accessToken
        if (!isBlank(webhookUrl)) {
            channel.setWebhookUrl(webhookUrl);
            // Register webhook with Telegram Bot API
            try {
                String setWebhookUrl = String.format(
                        "https://api.telegram.org/bot%s/setWebhook?url=%s/api/v1/webhook/telegram/%s",
                        botToken, webhookUrl, botToken);
                Map result = restTemplate.getForObject(setWebhookUrl, Map.class);
                log.info("Telegram setWebhook result: {}", result);
            } catch (Exception e) {
                log.warn("Failed to register Telegram webhook: {}", e.getMessage());
            }
        }

        channelRepository.save(channel);
        log.info("Telegram channel is ready with botToken configured");
    }

    private boolean isBlank(String v) { return v == null || v.isBlank(); }
}
