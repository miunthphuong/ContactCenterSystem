package com.contactcenter.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ErpPromotionResponse {
    private Long id;
    private String name;
    private String code;
    private Double discountAmount;
    private Double discountPercentage;
    private LocalDate validFrom;
    private LocalDate validTo;
    private Integer maxUsageCount;
    private Integer usageCount;
    private String status;
}
