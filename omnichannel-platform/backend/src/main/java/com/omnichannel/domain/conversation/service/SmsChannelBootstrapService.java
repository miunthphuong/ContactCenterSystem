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
@Order(8)
public class SmsChannelBootstrapService implements ApplicationRunner {

    private final ChannelRepository channelRepository;

    @Value("${sms.auto-provision:false}")
    private boolean autoProvision;

    @Value("${sms.channel-name:SMS Support}")
    private String channelName;

    @Value("${sms.twilio-account-sid:}")
    private String twilioAccountSid;

    @Value("${sms.twilio-auth-token:}")
    private String twilioAuthToken;

    @Value("${sms.identifier:}")
    private String identifier;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!autoProvision) {
            log.info("SMS auto-provision disabled");
            return;
        }
        if (isBlank(twilioAccountSid) || isBlank(twilioAuthToken)) {
            log.info("Skip SMS auto-provision: twilio-account-sid or twilio-auth-token is empty");
            return;
        }

        // Use findByType with stream to safely handle multiple results
        boolean hasActiveSms = channelRepository.findByType(ChannelType.SMS).stream()
                .anyMatch(Channel::isActive);
        
        if (hasActiveSms) {
            log.info("SMS channel already exists, skipping auto-provision");
            return;
        }

        Channel channel = Channel.builder()
                .name(isBlank(channelName) ? "SMS Support" : channelName)
                .type(ChannelType.SMS)
                .active(true)
                .build();

        channel.setAccessToken(twilioAuthToken);
        
        // Store Twilio account SID in pageId for routing
        if (!isBlank(twilioAccountSid)) {
            channel.setPageId(twilioAccountSid);
        }
        
        // Store phone number for routing inbound SMS
        if (!isBlank(identifier)) {
            channel.setIdentifier(identifier);
        }

        channelRepository.save(channel);
        log.info("SMS channel is ready with accountSid={}", twilioAccountSid);
    }

    private boolean isBlank(String v) { return v == null || v.isBlank(); }
}
