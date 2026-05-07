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

/**
 * Auto-provision generic marketplace channels:
 * TikTok, Shopee, Lazada, Tiki, YouTube, Google Business, Call, SMS_GENERIC
 * These channels typically don't require credentials for basic webhook setup.
 */
@Slf4j
@Service
@RequiredArgsConstructor
@Order(9)
public class GenericChannelBootstrapService implements ApplicationRunner {

    private final ChannelRepository channelRepository;

    @Value("${tiktok.auto-provision:false}")
    private boolean tiktokAutoProvision;

    @Value("${tiktok.channel-name:TikTok Shop}")
    private String tiktokChannelName;

    @Value("${shopee.auto-provision:false}")
    private boolean shopeeAutoProvision;

    @Value("${shopee.channel-name:Shopee Chat}")
    private String shopeeChannelName;

    @Value("${lazada.auto-provision:false}")
    private boolean lazadaAutoProvision;

    @Value("${lazada.channel-name:Lazada Chat}")
    private String lazadaChannelName;

    @Value("${tiki.auto-provision:false}")
    private boolean tikiAutoProvision;

    @Value("${tiki.channel-name:Tiki Chat}")
    private String tikiChannelName;

    @Value("${youtube.auto-provision:false}")
    private boolean youtubeAutoProvision;

    @Value("${youtube.channel-name:YouTube Comments}")
    private String youtubeChannelName;

    @Value("${google-business.auto-provision:false}")
    private boolean googleBusinessAutoProvision;

    @Value("${google-business.channel-name:Google Business}")
    private String googleBusinessChannelName;

    @Value("${call.auto-provision:false}")
    private boolean callAutoProvision;

    @Value("${call.channel-name:Phone Calls}")
    private String callChannelName;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        // TikTok
        if (tiktokAutoProvision && !hasActiveChannel(ChannelType.TIKTOK)) {
            Channel channel = Channel.builder()
                    .name(isBlank(tiktokChannelName) ? "TikTok Shop" : tiktokChannelName)
                    .type(ChannelType.TIKTOK)
                    .active(true)
                    .build();
            channelRepository.save(channel);
            log.info("TikTok channel auto-provisioned");
        }

        // Shopee
        if (shopeeAutoProvision && !hasActiveChannel(ChannelType.SHOPEE)) {
            Channel channel = Channel.builder()
                    .name(isBlank(shopeeChannelName) ? "Shopee Chat" : shopeeChannelName)
                    .type(ChannelType.SHOPEE)
                    .active(true)
                    .build();
            channelRepository.save(channel);
            log.info("Shopee channel auto-provisioned");
        }

        // Lazada
        if (lazadaAutoProvision && !hasActiveChannel(ChannelType.LAZADA)) {
            Channel channel = Channel.builder()
                    .name(isBlank(lazadaChannelName) ? "Lazada Chat" : lazadaChannelName)
                    .type(ChannelType.LAZADA)
                    .active(true)
                    .build();
            channelRepository.save(channel);
            log.info("Lazada channel auto-provisioned");
        }

        // Tiki
        if (tikiAutoProvision && !hasActiveChannel(ChannelType.TIKI)) {
            Channel channel = Channel.builder()
                    .name(isBlank(tikiChannelName) ? "Tiki Chat" : tikiChannelName)
                    .type(ChannelType.TIKI)
                    .active(true)
                    .build();
            channelRepository.save(channel);
            log.info("Tiki channel auto-provisioned");
        }

        // YouTube
        if (youtubeAutoProvision && !hasActiveChannel(ChannelType.YOUTUBE)) {
            Channel channel = Channel.builder()
                    .name(isBlank(youtubeChannelName) ? "YouTube Comments" : youtubeChannelName)
                    .type(ChannelType.YOUTUBE)
                    .active(true)
                    .build();
            channelRepository.save(channel);
            log.info("YouTube channel auto-provisioned");
        }

        // Google Business
        if (googleBusinessAutoProvision && !hasActiveChannel(ChannelType.GOOGLE_BUSINESS)) {
            Channel channel = Channel.builder()
                    .name(isBlank(googleBusinessChannelName) ? "Google Business" : googleBusinessChannelName)
                    .type(ChannelType.GOOGLE_BUSINESS)
                    .active(true)
                    .build();
            channelRepository.save(channel);
            log.info("Google Business channel auto-provisioned");
        }

        // Call
        if (callAutoProvision && !hasActiveChannel(ChannelType.CALL)) {
            Channel channel = Channel.builder()
                    .name(isBlank(callChannelName) ? "Phone Calls" : callChannelName)
                    .type(ChannelType.CALL)
                    .active(true)
                    .build();
            channelRepository.save(channel);
            log.info("Call channel auto-provisioned");
        }
    }

    private boolean hasActiveChannel(ChannelType type) {
        return channelRepository.findByType(type).stream()
                .anyMatch(Channel::isActive);
    }

    private boolean isBlank(String v) { return v == null || v.isBlank(); }
}
