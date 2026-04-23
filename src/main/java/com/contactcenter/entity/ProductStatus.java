package com.contactcenter.entity;

/**
 * Enum for product status
 */
public enum ProductStatus {
    ACTIVE("Product is active and available"),
    INACTIVE("Product is inactive"),
    DISCONTINUED("Product has been discontinued"),
    OUT_OF_STOCK("Product is out of stock");

    private final String description;

    ProductStatus(String description) {
        this.description = description;
    }

    public String getDescription() {
        return description;
    }
}
