package com.contactcenter.entity;

/**
 * Enum for ticket priority
 */
public enum TicketPriority {
    LOW("Low priority"),
    MEDIUM("Medium priority"),
    HIGH("High priority"),
    CRITICAL("Critical priority");

    private final String description;

    TicketPriority(String description) {
        this.description = description;
    }

    public String getDescription() {
        return description;
    }
}
