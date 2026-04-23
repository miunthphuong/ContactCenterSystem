package com.contactcenter.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * DTO for creating a new ticket
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateTicketRequest {

    @NotBlank(message = "Ticket title is required")
    @Size(min = 5, max = 200, message = "Title must be between 5 and 200 characters")
    private String title;

    @NotBlank(message = "Ticket description is required")
    @Size(min = 10, max = 5000, message = "Description must be between 10 and 5000 characters")
    private String description;

    @NotNull(message = "Customer ID is required")
    private Long customerId;

    @Size(max = 100, message = "Category must not exceed 100 characters")
    private String category;

    private String priority;  // LOW, MEDIUM, HIGH, CRITICAL

    private Boolean autoAssign;  // Default: true

    public Boolean isAutoAssign() {
        return autoAssign != null ? autoAssign : true;
    }
}
