package com.contactcenter.entity;

/**
 * Enum for ticket status
 */
public enum TicketStatus {
    OPEN("Ticket is open and waiting for assignment"),
    IN_PROGRESS("Ticket is being handled by an agent"),
    ON_HOLD("Ticket is on hold waiting for customer response"),
    RESOLVED("Ticket has been resolved"),
    CLOSED("Ticket has been closed"),
    REOPENED("Ticket has been reopened"),
    ESCALATED("Ticket has been escalated");

    private final String description;

    TicketStatus(String description) {
        this.description = description;
    }

    public String getDescription() {
        return description;
    }
}
