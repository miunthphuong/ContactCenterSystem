package com.contactcenter.entity;

/**
 * Enum for promotion status
 */
public enum PromotionStatus {
    ACTIVE("Promotion is active"),
    SCHEDULED("Promotion is scheduled for future"),
    PAUSED("Promotion is paused"),
    EXPIRED("Promotion has expired"),
    ENDED("Promotion has ended"),
    CANCELLED("Promotion has been cancelled");

    private final String description;

    PromotionStatus(String description) {
        this.description = description;
    }

    public String getDescription() {
        return description;
    }
}
