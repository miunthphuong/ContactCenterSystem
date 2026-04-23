package com.contactcenter.exception;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Custom API Exception for uniform error handling
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ApiException extends RuntimeException {
    private String message;
    private String errorCode;
    private int statusCode;

    public ApiException(String message, String errorCode) {
        super(message);
        this.message = message;
        this.errorCode = errorCode;
        this.statusCode = 400;
    }

    public ApiException(String message, String errorCode, int statusCode) {
        super(message);
        this.message = message;
        this.errorCode = errorCode;
        this.statusCode = statusCode;
    }
}
