package com.omnichannel.domain.chatbot.repository;

import com.omnichannel.domain.chatbot.entity.BotDataSource;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface BotDataSourceRepository extends JpaRepository<BotDataSource, UUID> {
}
