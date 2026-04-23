package com.contactcenter.service;

import com.contactcenter.dto.ErpCustomerResponse;
import com.contactcenter.dto.ErpProductResponse;
import com.contactcenter.dto.ErpPromotionResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;
import reactor.core.publisher.Mono;

import java.time.Duration;
import java.util.Arrays;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class ErpClient {
    private final WebClient.Builder webClientBuilder;
    private final RedisTemplate<String, Object> redisTemplate;

    @Value("${erp.api.base-url}")
    private String erpBaseUrl;

    private static final Duration CUSTOMER_TTL = Duration.ofMinutes(5);
    private static final Duration PRODUCT_TTL = Duration.ofMinutes(30);

    public ErpCustomerResponse getCustomerByPhone(String phone) {
        String cacheKey = "erp:customer:phone:" + phone;
        ValueOperations<String, Object> ops = redisTemplate.opsForValue();
        ErpCustomerResponse cached = (ErpCustomerResponse) ops.get(cacheKey);
        if (cached != null) {
            log.info("Customer found in cache for phone: {}", phone);
            return cached;
        }
        try {
            ErpCustomerResponse customer = webClientBuilder.build()
                    .get()
                    .uri(erpBaseUrl + "/customers/phone/{phone}", phone)
                    .retrieve()
                    .bodyToMono(ErpCustomerResponse.class)
                    .timeout(Duration.ofSeconds(5))
                    .retry(2)
                    .onErrorResume(WebClientResponseException.class, ex -> {
                        log.error("ERP customer fetch error: {}", ex.getMessage());
                        return Mono.empty();
                    })
                    .block();
            if (customer != null) {
                ops.set(cacheKey, customer, CUSTOMER_TTL);
            }
            return customer;
        } catch (Exception e) {
            log.error("ERP customer fetch failed, fallback to cache: {}", e.getMessage());
            return cached;
        }
    }

    public List<ErpProductResponse> getAllProducts() {
        String cacheKey = "erp:products:all";
        ValueOperations<String, Object> ops = redisTemplate.opsForValue();
        List<ErpProductResponse> cached = (List<ErpProductResponse>) ops.get(cacheKey);
        if (cached != null) {
            log.info("Products found in cache");
            return cached;
        }
        try {
            ErpProductResponse[] products = webClientBuilder.build()
                    .get()
                    .uri(erpBaseUrl + "/products")
                    .retrieve()
                    .bodyToMono(ErpProductResponse[].class)
                    .timeout(Duration.ofSeconds(10))
                    .retry(2)
                    .onErrorResume(WebClientResponseException.class, ex -> {
                        log.error("ERP products fetch error: {}", ex.getMessage());
                        return Mono.empty();
                    })
                    .block();
            if (products != null) {
                List<ErpProductResponse> productList = Arrays.asList(products);
                ops.set(cacheKey, productList, PRODUCT_TTL);
                return productList;
            }
            return List.of();
        } catch (Exception e) {
            log.error("ERP products fetch failed, fallback to cache: {}", e.getMessage());
            return cached != null ? cached : List.of();
        }
    }

    public List<ErpPromotionResponse> getAllPromotions() {
        String cacheKey = "erp:promotions:all";
        ValueOperations<String, Object> ops = redisTemplate.opsForValue();
        List<ErpPromotionResponse> cached = (List<ErpPromotionResponse>) ops.get(cacheKey);
        if (cached != null) {
            log.info("Promotions found in cache");
            return cached;
        }
        try {
            ErpPromotionResponse[] promotions = webClientBuilder.build()
                    .get()
                    .uri(erpBaseUrl + "/promotions")
                    .retrieve()
                    .bodyToMono(ErpPromotionResponse[].class)
                    .timeout(Duration.ofSeconds(10))
                    .retry(2)
                    .onErrorResume(WebClientResponseException.class, ex -> {
                        log.error("ERP promotions fetch error: {}", ex.getMessage());
                        return Mono.empty();
                    })
                    .block();
            if (promotions != null) {
                List<ErpPromotionResponse> promotionList = Arrays.asList(promotions);
                ops.set(cacheKey, promotionList, PRODUCT_TTL);
                return promotionList;
            }
            return List.of();
        } catch (Exception e) {
            log.error("ERP promotions fetch failed, fallback to cache: {}", e.getMessage());
            return cached != null ? cached : List.of();
        }
    }
}
