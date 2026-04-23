package com.contactcenter.entity;

/**
 * Enum for message type
 */
public enum MessageType {
    TEXT("Text message"),
    IMAGE("Image attachment"),
    FILE("File attachment"),
    SYSTEM("System message"),
    NOTE("Internal note");

    private final String description;

    MessageType(String description) {
        this.description = description;
    }

    public String getDescription() {
        return description;
    }
}
