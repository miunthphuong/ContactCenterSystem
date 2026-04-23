package com.contactcenter;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Main application entry point for Contact Center System
 */
@SpringBootApplication
@EnableCaching
@EnableScheduling
public class ContactCenterSystemApplication {

    public static void main(String[] args) {
        SpringApplication.run(ContactCenterSystemApplication.class, args);
    }

}
