package com.contactcenter.service;

import com.contactcenter.dto.MessageResponse;
import com.contactcenter.dto.SendMessageRequest;
import com.contactcenter.entity.Message;
import com.contactcenter.entity.MessageType;
import com.contactcenter.entity.Ticket;
import com.contactcenter.entity.User;
import com.contactcenter.exception.ApiException;
import com.contactcenter.exception.ResourceNotFoundException;
import com.contactcenter.repository.MessageRepository;
import com.contactcenter.repository.TicketRepository;
import com.contactcenter.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class MessageService {
    private final MessageRepository messageRepository;
    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;

    /**
     * Send a message (creates and saves a new message)
     */
    @Transactional
    public MessageResponse sendMessage(SendMessageRequest request) {
        log.info("Sending message for ticket {} from sender {}", request.getTicketId(), request.getSenderId());
        Ticket ticket = ticketRepository.findById(request.getTicketId())
                .orElseThrow(() -> new ResourceNotFoundException("Ticket", "id", request.getTicketId()));
        User sender = userRepository.findById(request.getSenderId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", request.getSenderId()));
        User receiver = null;
        if (request.getReceiverId() != null) {
            receiver = userRepository.findById(request.getReceiverId())
                    .orElseThrow(() -> new ResourceNotFoundException("User", "id", request.getReceiverId()));
        }
        MessageType type = MessageType.TEXT;
        if (request.getMessageType() != null) {
            try {
                type = MessageType.valueOf(request.getMessageType().toUpperCase());
            } catch (IllegalArgumentException ignored) {}
        }
        Message message = Message.builder()
                .ticket(ticket)
                .sender(sender)
                .receiver(receiver)
                .content(request.getContent())
                .messageType(type)
                .isRead(false)
                .timestamp(LocalDateTime.now())
                .build();
        Message saved = messageRepository.save(message);
        return mapToResponse(saved);
    }

    /**
     * Get all messages for a ticket (paginated)
     */
    @Transactional(readOnly = true)
    public Page<MessageResponse> getMessagesByTicket(Long ticketId, int page, int size) {
        log.info("Fetching messages for ticket {} page {} size {}", ticketId, page, size);
        Page<Message> messages = messageRepository.findByTicketId(ticketId, PageRequest.of(page, size));
        return messages.map(this::mapToResponse);
    }

    /**
     * Get full conversation history for a ticket (chronological)
     */
    @Transactional(readOnly = true)
    public List<MessageResponse> getConversationHistory(Long ticketId) {
        log.info("Fetching conversation history for ticket {}", ticketId);
        List<Message> messages = messageRepository.findConversationByTicketId(ticketId);
        return messages.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    /**
     * Helper: map Message entity to MessageResponse DTO
     */
    private MessageResponse mapToResponse(Message message) {
        return MessageResponse.builder()
                .id(message.getId())
                .ticketId(message.getTicket().getId())
                .senderId(message.getSender() != null ? message.getSender().getId() : null)
                .senderName(message.getSender() != null ? message.getSender().getFullName() : null)
                .receiverId(message.getReceiver() != null ? message.getReceiver().getId() : null)
                .receiverName(message.getReceiver() != null ? message.getReceiver().getFullName() : null)
                .content(message.getContent())
                .messageType(message.getMessageType().name())
                .isRead(message.getIsRead())
                .timestamp(message.getTimestamp())
                .build();
    }
}
