package com.omnichannel.domain.system.dto;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class DataPreviewDto {
    private List<DomainCountDto> domains;
    private long totalRecords;

    @Data
    @Builder
    public static class DomainCountDto {
        private String key;
        private String label;
        private long count;
        private List<String> dependsOn; // keys of domains that will also be affected
        private String description;
        private boolean dangerous;
    }
}
