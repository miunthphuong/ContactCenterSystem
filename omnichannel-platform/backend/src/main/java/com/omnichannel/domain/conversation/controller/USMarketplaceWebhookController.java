package com.omnichannel.domain.conversation.controller;

import com.omnichannel.domain.conversation.dto.MessageDto;
import com.omnichannel.domain.conversation.service.GenericChannelMessengerService;
import com.omnichannel.domain.conversation.entity.ChannelType;
import com.omnichannel.shared.dto.ApiResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Unified webhook controller for all US marketplace channels.
 * Handles: Amazon, eBay, Etsy, Walmart, Best Buy, Target, Home Depot, Mercari
 */
@Slf4j
@RestController
@RequestMapping("/v1/webhook")
@RequiredArgsConstructor
public class USMarketplaceWebhookController {

    private final GenericChannelMessengerService genericChannelMessengerService;

    // ==================== AMAZON ====================

    @PostMapping("/amazon")
    public ResponseEntity<ApiResponse<MessageDto>> receiveAmazon(@RequestBody Map<String, Object> payload) {
        log.debug("Received Amazon webhook from sellerId={}", payload.get("seller_id"));
        
        String senderId = (String) payload.getOrDefault("buyer_id", "amazon_buyer");
        String message = (String) payload.getOrDefault("message", "");
        String pageId = (String) payload.getOrDefault("seller_id", null);
        
        MessageDto dto = genericChannelMessengerService.handleIncomingMessage(
                ChannelType.AMAZON, senderId, null, "AMAZON", "Amazon Order Inquiry", message, pageId);
        
        return ResponseEntity.ok(ApiResponse.ok("Message received", dto));
    }

    // ==================== EBAY ====================

    @PostMapping("/ebay")
    public ResponseEntity<ApiResponse<MessageDto>> receiveEbay(@RequestBody Map<String, Object> payload) {
        log.debug("Received eBay webhook");
        
        String senderId = (String) payload.getOrDefault("buyer_id", "ebay_buyer");
        String message = (String) payload.getOrDefault("message", "");
        String pageId = (String) payload.getOrDefault("seller_id", null);
        
        MessageDto dto = genericChannelMessengerService.handleIncomingMessage(
                ChannelType.EBAY, senderId, null, "EBAY", "eBay Item Inquiry", message, pageId);
        
        return ResponseEntity.ok(ApiResponse.ok("Message received", dto));
    }

    // ==================== ETSY ====================

    @PostMapping("/etsy")
    public ResponseEntity<ApiResponse<MessageDto>> receiveEtsy(@RequestBody Map<String, Object> payload) {
        log.debug("Received Etsy webhook");
        
        String senderId = (String) payload.getOrDefault("buyer_id", "etsy_buyer");
        String message = (String) payload.getOrDefault("message", "");
        String pageId = (String) payload.getOrDefault("shop_id", null);
        
        MessageDto dto = genericChannelMessengerService.handleIncomingMessage(
                ChannelType.ETSY, senderId, null, "ETSY", "Etsy Shop Inquiry", message, pageId);
        
        return ResponseEntity.ok(ApiResponse.ok("Message received", dto));
    }

    // ==================== WALMART ====================

    @PostMapping("/walmart")
    public ResponseEntity<ApiResponse<MessageDto>> receiveWalmart(@RequestBody Map<String, Object> payload) {
        log.debug("Received Walmart webhook");
        
        String senderId = (String) payload.getOrDefault("buyer_id", "walmart_buyer");
        String message = (String) payload.getOrDefault("message", "");
        String pageId = (String) payload.getOrDefault("seller_id", null);
        
        MessageDto dto = genericChannelMessengerService.handleIncomingMessage(
                ChannelType.WALMART, senderId, null, "WALMART", "Walmart Order Question", message, pageId);
        
        return ResponseEntity.ok(ApiResponse.ok("Message received", dto));
    }

    // ==================== BEST BUY ====================

    @PostMapping("/bestbuy")
    public ResponseEntity<ApiResponse<MessageDto>> receiveBestBuy(@RequestBody Map<String, Object> payload) {
        log.debug("Received Best Buy webhook");
        
        String senderId = (String) payload.getOrDefault("buyer_id", "bestbuy_buyer");
        String message = (String) payload.getOrDefault("message", "");
        String pageId = (String) payload.getOrDefault("seller_id", null);
        
        MessageDto dto = genericChannelMessengerService.handleIncomingMessage(
                ChannelType.BEST_BUY, senderId, null, "BESTBUY", "Best Buy Product Question", message, pageId);
        
        return ResponseEntity.ok(ApiResponse.ok("Message received", dto));
    }

    // ==================== TARGET ====================

    @PostMapping("/target")
    public ResponseEntity<ApiResponse<MessageDto>> receiveTarget(@RequestBody Map<String, Object> payload) {
        log.debug("Received Target webhook");
        
        String senderId = (String) payload.getOrDefault("buyer_id", "target_buyer");
        String message = (String) payload.getOrDefault("message", "");
        String pageId = (String) payload.getOrDefault("seller_id", null);
        
        MessageDto dto = genericChannelMessengerService.handleIncomingMessage(
                ChannelType.TARGET, senderId, null, "TARGET", "Target Seller Inquiry", message, pageId);
        
        return ResponseEntity.ok(ApiResponse.ok("Message received", dto));
    }

    // ==================== HOME DEPOT ====================

    @PostMapping("/homedepot")
    public ResponseEntity<ApiResponse<MessageDto>> receiveHomeDepot(@RequestBody Map<String, Object> payload) {
        log.debug("Received Home Depot webhook");
        
        String senderId = (String) payload.getOrDefault("buyer_id", "homedepot_buyer");
        String message = (String) payload.getOrDefault("message", "");
        String pageId = (String) payload.getOrDefault("seller_id", null);
        
        MessageDto dto = genericChannelMessengerService.handleIncomingMessage(
                ChannelType.HOME_DEPOT, senderId, null, "HOMEDEPOT", "Home Depot Product Question", message, pageId);
        
        return ResponseEntity.ok(ApiResponse.ok("Message received", dto));
    }

    // ==================== MERCARI ====================

    @PostMapping("/mercari")
    public ResponseEntity<ApiResponse<MessageDto>> receiveMercari(@RequestBody Map<String, Object> payload) {
        log.debug("Received Mercari webhook");
        
        String senderId = (String) payload.getOrDefault("buyer_id", "mercari_buyer");
        String message = (String) payload.getOrDefault("message", "");
        String pageId = (String) payload.getOrDefault("seller_id", null);
        
        MessageDto dto = genericChannelMessengerService.handleIncomingMessage(
                ChannelType.MERCARI, senderId, null, "MERCARI", "Mercari Item Question", message, pageId);
        
        return ResponseEntity.ok(ApiResponse.ok("Message received", dto));
    }

    // ==================== HEALTH CHECKS ====================

    @GetMapping("/{marketplace}/health")
    public ResponseEntity<ApiResponse<String>> health(@PathVariable String marketplace) {
        return ResponseEntity.ok(ApiResponse.ok(marketplace + " marketplace webhook active"));
    }
}
