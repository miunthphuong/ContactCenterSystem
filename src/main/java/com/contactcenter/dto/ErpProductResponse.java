package com.contactcenter.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ErpProductResponse {
    private Long id;
    private String name;
    private String sku;
    private Double price;
    private String description;
    private String imageUrl;
    private String category;
    private Integer stockQuantity;
    private String status;
}
