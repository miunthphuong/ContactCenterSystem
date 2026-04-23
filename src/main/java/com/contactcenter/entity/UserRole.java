package com.contactcenter.entity;

/**
 * Enum for user roles in the contact center system
 */
public enum UserRole {
    ADMIN("Administrator - Full system access"),
    AGENT("Agent - Handle customer tickets and messages"),
    SUPERVISOR("Supervisor - Agent management and monitoring"),
    ANALYST("Analyst - Reporting and analytics");

    private final String description;

    UserRole(String description) {
        this.description = description;
    }

    public String getDescription() {
        return description;
    }
}
