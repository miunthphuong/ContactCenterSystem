package com.contactcenter.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DashboardMetrics {
    private long totalTickets;
    private long openTickets;
    private long activeAgents;
    private Map<String, Long> ticketsByStatus;
    private double slaRate; // % tickets resolved/created
}
