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
public class MsTeamsChannelBootstrapService implements ApplicationRunner {

    private final ChannelRepository channelRepository;

    @Value("${msteams.auto-provision:true}")
    private boolean autoProvision;

    @Value("${msteams.channel-name:Microsoft Teams}")
    private String channelName;

    @Value("${msteams.app-id:}")
    private String appId;

    @Value("${msteams.app-password:}")
    private String appPassword;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!autoProvision) {
            log.info("MS Teams auto-provision disabled");
            return;
        }

        if (isBlank(appId) || isBlank(appPassword)) {
            log.info("Skip MS Teams auto-provision: app-id or app-password is empty");
            return;
        }

        boolean hasActive = channelRepository.findByType(ChannelType.MS_TEAMS).stream()
                .anyMatch(Channel::isActive);

        if (hasActive) {
            log.info("MS Teams channel already exists, skipping auto-provision");
            return;
        }

        Channel channel = Channel.builder()
                .name(isBlank(channelName) ? "Microsoft Teams" : channelName)
                .type(ChannelType.MS_TEAMS)
                .active(true)
                .build();

        channel.setPageId(appId);
        channel.setAccessToken(appPassword);

        channelRepository.save(channel);
        log.info("MS Teams channel is ready with appId={}", appId);
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
