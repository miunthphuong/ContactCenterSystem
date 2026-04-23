package com.contactcenter.dto;

import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * DTO for updating an existing ticket
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateTicketRequest {

    @Size(min = 5, max = 200, message = "Title must be between 5 and 200 characters")
    private String title;

    @Size(min = 10, max = 5000, message = "Description must be between 10 and 5000 characters")
    private String description;

    private String status;  // OPEN, IN_PROGRESS, ON_HOLD, RESOLVED, CLOSED, REOPENED, ESCALATED

    private String priority;  // LOW, MEDIUM, HIGH, CRITICAL

    @Size(max = 100, message = "Category must not exceed 100 characters")
    private String category;

    private Long assignedAgentId;

    @Size(max = 2000, message = "Resolution notes must not exceed 2000 characters")
    private String resolutionNotes;
}
