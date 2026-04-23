package com.contactcenter.entity;

/**
 * Enum for customer status
 */
public enum CustomerStatus {
    ACTIVE("Customer account is active"),
    INACTIVE("Customer account is inactive"),
    BANNED("Customer account is banned"),
    DELETED("Customer account is deleted");

    private final String description;

    CustomerStatus(String description) {
        this.description = description;
    }

    public String getDescription() {
        return description;
    }
}
