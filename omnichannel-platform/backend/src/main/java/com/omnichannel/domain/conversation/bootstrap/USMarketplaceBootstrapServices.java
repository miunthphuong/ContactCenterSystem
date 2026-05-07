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
 * Bootstrap services for all US marketplace channels.
 * Auto-provisions channels from environment variables at startup.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class USMarketplaceBootstrapServices {

    private final ChannelRepository channelRepository;

    @Value("${ebay.enabled:false}")
    private boolean ebayEnabled;
    @Value("${ebay.seller-id:}")
    private String ebaySellerId;
    @Value("${ebay.token:}")
    private String ebayToken;

    @Value("${etsy.enabled:false}")
    private boolean etsyEnabled;
    @Value("${etsy.shop-id:}")
    private String etsyShopId;
    @Value("${etsy.token:}")
    private String etsyToken;

    @Value("${walmart.enabled:false}")
    private boolean walmartEnabled;
    @Value("${walmart.seller-id:}")
    private String walmartSellerId;
    @Value("${walmart.token:}")
    private String walmartToken;

    @Value("${bestbuy.enabled:false}")
    private boolean bestbuyEnabled;
    @Value("${bestbuy.seller-id:}")
    private String bestbuySellerId;
    @Value("${bestbuy.token:}")
    private String bestbuyToken;

    @Value("${target.enabled:false}")
    private boolean targetEnabled;
    @Value("${target.seller-id:}")
    private String targetSellerId;
    @Value("${target.token:}")
    private String targetToken;

    @Value("${homedepot.enabled:false}")
    private boolean homedepotEnabled;
    @Value("${homedepot.seller-id:}")
    private String homedepotSellerId;
    @Value("${homedepot.token:}")
    private String homedepotToken;

    @Value("${mercari.enabled:false}")
    private boolean mercariEnabled;
    @Value("${mercari.seller-id:}")
    private String mercariSellerId;
    @Value("${mercari.token:}")
    private String mercariToken;

    @Bean(name = "ebayBootstrap")
    public Runnable ebayBootstrap() {
        return () -> bootstrapChannel("eBay", ChannelType.EBAY, ebayEnabled, ebaySellerId, ebayToken);
    }

    @Bean(name = "etsyBootstrap")
    public Runnable etsyBootstrap() {
        return () -> bootstrapChannel("Etsy", ChannelType.ETSY, etsyEnabled, etsyShopId, etsyToken);
    }

    @Bean(name = "walmartBootstrap")
    public Runnable walmartBootstrap() {
        return () -> bootstrapChannel("Walmart Marketplace", ChannelType.WALMART, walmartEnabled, walmartSellerId, walmartToken);
    }

    @Bean(name = "bestbuyBootstrap")
    public Runnable bestbuyBootstrap() {
        return () -> bootstrapChannel("Best Buy Marketplace", ChannelType.BEST_BUY, bestbuyEnabled, bestbuySellerId, bestbuyToken);
    }

    @Bean(name = "targetBootstrap")
    public Runnable targetBootstrap() {
        return () -> bootstrapChannel("Target Marketplace", ChannelType.TARGET, targetEnabled, targetSellerId, targetToken);
    }

    @Bean(name = "homedepotBootstrap")
    public Runnable homedepotBootstrap() {
        return () -> bootstrapChannel("Home Depot Marketplace", ChannelType.HOME_DEPOT, homedepotEnabled, homedepotSellerId, homedepotToken);
    }

    @Bean(name = "mercariBootstrap")
    public Runnable mercariBootstrap() {
        return () -> bootstrapChannel("Mercari", ChannelType.MERCARI, mercariEnabled, mercariSellerId, mercariToken);
    }

    private void bootstrapChannel(String name, ChannelType type, boolean enabled, String sellerId, String token) {
        if (!enabled) {
            log.info("{} auto-provision disabled", name);
            return;
        }

        if (sellerId == null || sellerId.isBlank() || token == null || token.isBlank()) {
            log.warn("{} auto-provision skipped: missing sellerId or token", name);
            return;
        }

        boolean exists = channelRepository.findByType(type).stream()
                .anyMatch(ch -> ch.isActive() && !ch.isDeleted());
        if (exists) {
            log.info("{} channel already exists, skipping auto-provision", name);
            return;
        }

        Channel channel = Channel.builder()
                .name(name)
                .type(type)
                .pageId(sellerId)
                .accessToken(token)
                .active(true)
                .build();

        channelRepository.save(channel);
        log.info("{} channel auto-provisioned successfully", name);
    }
}
