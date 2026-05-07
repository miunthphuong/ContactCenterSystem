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
@Order(7)
public class EmailChannelBootstrapService implements ApplicationRunner {

    private final ChannelRepository channelRepository;

    @Value("${email.auto-provision:false}")
    private boolean autoProvision;

    @Value("${email.channel-name:Email Support}")
    private String channelName;

    @Value("${email.mailgun-domain:}")
    private String mailgunDomain;

    @Value("${email.mailgun-api-key:}")
    private String mailgunApiKey;

    @Value("${email.identifier:}")
    private String identifier;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!autoProvision) {
            log.info("Email auto-provision disabled");
            return;
        }
        if (isBlank(mailgunDomain) || isBlank(mailgunApiKey)) {
            log.info("Skip Email auto-provision: mailgun-domain or mailgun-api-key is empty");
            return;
        }

        // Use findByType with stream to safely handle multiple results
        boolean hasActiveEmail = channelRepository.findByType(ChannelType.EMAIL).stream()
                .anyMatch(Channel::isActive);
        
        if (hasActiveEmail) {
            log.info("Email channel already exists, skipping auto-provision");
            return;
        }

        Channel channel = Channel.builder()
                .name(isBlank(channelName) ? "Email Support" : channelName)
                .type(ChannelType.EMAIL)
                .active(true)
                .build();

        channel.setAccessToken(mailgunApiKey);
        
        // Store Mailgun domain in pageId for routing
        if (!isBlank(mailgunDomain)) {
            channel.setPageId(mailgunDomain);
        }
        
        // Store email address for routing inbound emails
        if (!isBlank(identifier)) {
            channel.setIdentifier(identifier);
        }

        channelRepository.save(channel);
        log.info("Email channel is ready with domain={}", mailgunDomain);
    }

    private boolean isBlank(String v) { return v == null || v.isBlank(); }
}
