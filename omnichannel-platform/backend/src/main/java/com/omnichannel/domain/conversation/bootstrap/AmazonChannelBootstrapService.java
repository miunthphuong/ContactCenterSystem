package com.omnichannel.domain.conversation.bootstrap;

import com.omnichannel.domain.conversation.entity.Channel;
import com.omnichannel.domain.conversation.entity.ChannelType;
import com.omnichannel.domain.conversation.repository.ChannelRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.stereotype.Component;

/**
 * Bootstrap service to auto-provision Amazon Marketplace channel from environment variables.
 * Triggered at application startup via @ApplicationRunner.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AmazonChannelBootstrapService {

    private final ChannelRepository channelRepository;

    @Value("${amazon.enabled:false}")
    private boolean amazonEnabled;

    @Value("${amazon.seller-id:}")
    private String sellerId;

    @Value("${amazon.access-token:}")
    private String accessToken;

    @Bean(name = "amazonBootstrap")
    public Runnable amazonBootstrap() {
        return () -> {
            if (!amazonEnabled) {
                log.info("Amazon auto-provision disabled");
                return;
            }

            if (sellerId == null || sellerId.isBlank() || accessToken == null || accessToken.isBlank()) {
                log.warn("Amazon auto-provision skipped: missing sellerId or accessToken");
                return;
            }

            // Check if Amazon channel already exists
            boolean exists = channelRepository.findByType(ChannelType.AMAZON).stream()
                    .anyMatch(ch -> ch.isActive() && !ch.isDeleted());
            if (exists) {
                log.info("Amazon channel already exists, skipping auto-provision");
                return;
            }

            Channel channel = Channel.builder()
                    .name("Amazon Marketplace")
                    .type(ChannelType.AMAZON)
                    .pageId(sellerId)
                    .accessToken(accessToken)
                    .active(true)
                    .build();

            channelRepository.save(channel);
            log.info("Amazon Marketplace channel auto-provisioned successfully");
        };
    }
}
