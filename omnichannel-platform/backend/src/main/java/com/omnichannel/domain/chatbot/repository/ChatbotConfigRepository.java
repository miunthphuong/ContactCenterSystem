package com.omnichannel.domain.chatbot.repository;

import com.omnichannel.domain.chatbot.entity.ChatbotConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ChatbotConfigRepository extends JpaRepository<ChatbotConfig, Long> {}
