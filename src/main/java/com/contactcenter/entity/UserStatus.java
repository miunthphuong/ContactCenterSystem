package com.contactcenter.entity;

/**
 * Enum for user account status
 */
public enum UserStatus {
    ACTIVE("User account is active"),
    INACTIVE("User account is inactive"),
    SUSPENDED("User account is suspended"),
    DELETED("User account is deleted");

    private final String description;

    UserStatus(String description) {
        this.description = description;
    }

    public String getDescription() {
        return description;
    }
}
