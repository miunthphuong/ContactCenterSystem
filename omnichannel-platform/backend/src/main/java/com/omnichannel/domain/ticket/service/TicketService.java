package com.omnichannel.domain.ticket.service;

import com.omnichannel.domain.auth.entity.User;
import com.omnichannel.domain.auth.repository.UserRepository;
import com.omnichannel.domain.conversation.entity.Conversation;
import com.omnichannel.domain.conversation.repository.ChannelRepository;
import com.omnichannel.domain.conversation.repository.ConversationRepository;
import com.omnichannel.domain.customer.entity.Customer;
import com.omnichannel.domain.customer.repository.CustomerRepository;
import com.omnichannel.domain.ticket.dto.*;
import com.omnichannel.domain.ticket.entity.Ticket;
import com.omnichannel.domain.ticket.entity.TicketComment;
import com.omnichannel.domain.ticket.entity.TicketPriority;
import com.omnichannel.domain.ticket.entity.TicketStatus;
import com.omnichannel.domain.ticket.repository.TicketCommentRepository;
import com.omnichannel.domain.ticket.repository.TicketRepository;
import com.omnichannel.domain.notification.service.NotificationService;
import com.omnichannel.shared.dto.PageResponse;
import com.omnichannel.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicLong;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class TicketService {

    private final TicketRepository ticketRepository;
    private final TicketCommentRepository ticketCommentRepository;
    private final CustomerRepository customerRepository;
    private final UserRepository userRepository;
    private final ChannelRepository channelRepository;
    private final ConversationRepository conversationRepository;
    private final NotificationService notificationService;

    private final AtomicLong ticketCounter = new AtomicLong(
            System.currentTimeMillis() % 100000
    );

    @Transactional(readOnly = true)
    public PageResponse<TicketDto> getAll(Pageable pageable, TicketStatus status, UUID customerId) {
        Page<Ticket> tickets;

        if (status != null && customerId != null) {
            tickets = ticketRepository.findByStatusAndCustomerIdAndDeletedFalse(status, customerId, pageable);
        } else if (status != null) {
            tickets = ticketRepository.findByStatusAndDeletedFalse(status, pageable);
        } else if (customerId != null) {
            tickets = ticketRepository.findByCustomerIdAndDeletedFalse(customerId, pageable);
        } else {
            tickets = ticketRepository.findAllByDeletedFalse(pageable);
        }

        Page<TicketDto> page = tickets.map(this::mapToDto);
        return PageResponse.from(page);
    }

    @Transactional(readOnly = true)
    public TicketDto getById(UUID id) {
        Ticket ticket = ticketRepository.findById(id)
                .filter(t -> !t.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found: " + id));
        return mapToDto(ticket);
    }

    @Transactional(readOnly = true)
    public TicketDto getByNumber(String number) {
        Ticket ticket = ticketRepository.findByTicketNumber(number)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found: " + number));
        return mapToDto(ticket);
    }

    @Transactional
    public TicketDto create(CreateTicketRequest request) {
        Customer customer = customerRepository.findById(request.customerId())
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + request.customerId()));

        String ticketNumber = generateTicketNumber();

        Ticket ticket = Ticket.builder()
                .ticketNumber(ticketNumber)
                .customer(customer)
                .title(request.title())
                .description(request.description())
                .status(TicketStatus.OPEN)
                .priority(request.priority() != null ? request.priority() : TicketPriority.MEDIUM)
                .category(request.category())
                .subCategory(request.subCategory())
                .slaDueAt(request.slaDueAt())
                .build();

        if (request.assignedAgentId() != null) {
            userRepository.findById(request.assignedAgentId())
                    .ifPresent(ticket::setAssignedAgent);
        }

        if (request.channelId() != null) {
            channelRepository.findById(request.channelId())
                    .ifPresent(ticket::setChannel);
        }

        if (request.conversationIds() != null) {
            for (UUID convId : request.conversationIds()) {
                Conversation conv = conversationRepository.findById(convId)
                        .filter(c -> !c.isDeleted())
                        .orElseThrow(() -> new ResourceNotFoundException("Conversation not found: " + convId));
                if (conv.getCustomer() == null || !conv.getCustomer().getId().equals(customer.getId())) {
                    throw new IllegalArgumentException(
                            "Conversation " + convId + " does not belong to customer " + customer.getId());
                }
                ticket.getConversations().add(conv);
            }
        }

        ticket = ticketRepository.save(ticket);
        log.info("Ticket created: {} ({})", ticket.getTicketNumber(), ticket.getId());
        return mapToDto(ticket);
    }

    @Transactional
    public TicketDto update(UUID id, UpdateTicketRequest request) {
        Ticket ticket = ticketRepository.findById(id)
                .filter(t -> !t.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found: " + id));

        if (request.title() != null) ticket.setTitle(request.title());
        if (request.description() != null) ticket.setDescription(request.description());
        if (request.status() != null) ticket.setStatus(request.status());
        if (request.priority() != null) ticket.setPriority(request.priority());
        if (request.category() != null) ticket.setCategory(request.category());
        if (request.subCategory() != null) ticket.setSubCategory(request.subCategory());
        if (request.slaDueAt() != null) ticket.setSlaDueAt(request.slaDueAt());
        if (request.assignedAgentId() != null) {
            userRepository.findById(request.assignedAgentId()).ifPresent(ticket::setAssignedAgent);
        }

        return mapToDto(ticketRepository.save(ticket));
    }

    @Transactional
    public TicketDto assign(UUID id, UUID agentId) {
        Ticket ticket = ticketRepository.findById(id)
                .filter(t -> !t.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found: " + id));

        User agent = userRepository.findById(agentId)
                .orElseThrow(() -> new ResourceNotFoundException("Agent not found: " + agentId));

        ticket.setAssignedAgent(agent);
        if (ticket.getStatus() == TicketStatus.OPEN) {
            ticket.setStatus(TicketStatus.IN_PROGRESS);
        }

        TicketDto dto = mapToDto(ticketRepository.save(ticket));
        try {
            notificationService.notifyAgentNewTicket(agentId, dto);
        } catch (Exception e) {
            log.warn("Failed to send ticket assignment notification to agent {}: {}", agentId, e.getMessage());
        }
        return dto;
    }

    @Transactional
    public TicketDto updateStatus(UUID id, TicketStatus status) {
        Ticket ticket = ticketRepository.findById(id)
                .filter(t -> !t.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found: " + id));

        TicketStatus previousStatus = ticket.getStatus();
        ticket.setStatus(status);

        if (status == TicketStatus.RESOLVED && ticket.getResolvedAt() == null) {
            ticket.setResolvedAt(LocalDateTime.now());
        }
        if (status == TicketStatus.CLOSED && ticket.getClosedAt() == null) {
            ticket.setClosedAt(LocalDateTime.now());
        }
        if (status == TicketStatus.OPEN &&
                (previousStatus == TicketStatus.RESOLVED || previousStatus == TicketStatus.CLOSED)) {
            ticket.setReopenCount(ticket.getReopenCount() + 1);
            ticket.setResolvedAt(null);
            ticket.setClosedAt(null);
        }

        return mapToDto(ticketRepository.save(ticket));
    }

    @Transactional
    public TicketDto addComment(UUID id, AddCommentRequest request, String authorEmail) {
        Ticket ticket = ticketRepository.findById(id)
                .filter(t -> !t.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found: " + id));

        User author = userRepository.findByEmailAndDeletedFalse(authorEmail).orElse(null);

        TicketComment comment = TicketComment.builder()
                .ticket(ticket)
                .author(author)
                .content(request.content())
                .internal(request.internal())
                .attachments(request.attachments() != null ? request.attachments() : List.of())
                .build();

        ticketCommentRepository.save(comment);
        ticket.getComments().add(comment);

        return mapToDto(ticket);
    }

    @Transactional
    public void escalate(UUID id) {
        Ticket ticket = ticketRepository.findById(id)
                .filter(t -> !t.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found: " + id));

        ticket.setPriority(TicketPriority.URGENT);
        ticket.setStatus(TicketStatus.ESCALATED);
        ticketRepository.save(ticket);
        log.info("Ticket {} escalated", ticket.getTicketNumber());
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getStats() {
        Map<String, Object> stats = new HashMap<>();
        long total = ticketRepository.count();
        stats.put("total", total);

        Map<String, Long> byStatus = new HashMap<>();
        for (TicketStatus s : TicketStatus.values()) {
            byStatus.put(s.name(), ticketRepository.countByStatus(s));
        }
        stats.put("byStatus", byStatus);
        return stats;
    }

    private String generateTicketNumber() {
        String year = String.valueOf(LocalDateTime.now().getYear());
        long seq = ticketCounter.incrementAndGet();
        return String.format("TK-%s-%05d", year, seq % 100000);
    }

    private TicketDto mapToDto(Ticket t) {
        List<TicketCommentDto> comments = t.getComments() != null
                ? t.getComments().stream().map(c -> new TicketCommentDto(
                        c.getId(),
                        t.getId(),
                        c.getAuthor() != null ? c.getAuthor().getId() : null,
                        c.getAuthor() != null ? c.getAuthor().getFullName() : null,
                        c.getContent(),
                        c.isInternal(),
                        c.getAttachments(),
                        c.getCreatedAt()
                )).collect(Collectors.toList())
                : List.of();

        return new TicketDto(
                t.getId(),
                t.getTicketNumber(),
                t.getCustomer() != null ? t.getCustomer().getId() : null,
                t.getCustomer() != null ? t.getCustomer().getFullName() : null,
                t.getCustomer() != null ? t.getCustomer().getPhone() : null,
                t.getAssignedAgent() != null ? t.getAssignedAgent().getId() : null,
                t.getAssignedAgent() != null ? t.getAssignedAgent().getFullName() : null,
                t.getChannel() != null ? t.getChannel().getId() : null,
                t.getChannel() != null ? t.getChannel().getName() : null,
                t.getConversations().stream().map(c -> c.getId()).collect(Collectors.toList()),
                t.getTitle(),
                t.getDescription(),
                t.getStatus(),
                t.getPriority(),
                t.getCategory(),
                t.getSubCategory(),
                t.getSlaDueAt(),
                t.getResolvedAt(),
                t.getClosedAt(),
                t.getReopenCount(),
                comments,
                t.getCreatedAt(),
                t.getUpdatedAt()
        );
    }

    @Transactional
    public TicketDto linkConversation(UUID ticketId, UUID conversationId) {
        Ticket ticket = ticketRepository.findById(ticketId)
                .filter(t -> !t.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found: " + ticketId));

        Conversation conv = conversationRepository.findById(conversationId)
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Conversation not found: " + conversationId));

        if (ticket.getCustomer() == null || conv.getCustomer() == null
                || !ticket.getCustomer().getId().equals(conv.getCustomer().getId())) {
            throw new IllegalArgumentException(
                    "Conversation " + conversationId + " does not belong to the same customer as ticket " + ticketId);
        }

        boolean alreadyLinked = ticket.getConversations().stream()
                .anyMatch(c -> c.getId().equals(conversationId));
        if (!alreadyLinked) {
            ticket.getConversations().add(conv);
            ticketRepository.save(ticket);
        }
        return mapToDto(ticket);
    }

    @Transactional
    public TicketDto unlinkConversation(UUID ticketId, UUID conversationId) {
        Ticket ticket = ticketRepository.findById(ticketId)
                .filter(t -> !t.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found: " + ticketId));

        ticket.getConversations().removeIf(c -> c.getId().equals(conversationId));
        ticketRepository.save(ticket);
        return mapToDto(ticket);
    }
}
