package com.omnichannel.domain.conversation.controller;

import com.omnichannel.domain.conversation.dto.SmsWebhookRequest;
import com.omnichannel.domain.conversation.service.SmsMessengerService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/v1/webhook")
@RequiredArgsConstructor
public class SmsWebhookController {

    private final SmsMessengerService smsMessengerService;

    /**
     * Receives inbound SMS via JSON webhook.
     * Map Twilio/other provider form params to SmsWebhookRequest before calling.
     */
    @PostMapping("/sms")
    public ResponseEntity<String> receive(@RequestBody SmsWebhookRequest request) {
        log.debug("Received SMS webhook from={}", request.getFrom());
        smsMessengerService.processWebhook(request);
        return ResponseEntity.ok("EVENT_RECEIVED");
    }

    /**
     * Twilio sends form-encoded POST.  Map to SmsWebhookRequest and process.
     */
    @PostMapping(value = "/sms/twilio", consumes = MediaType.APPLICATION_FORM_URLENCODED_VALUE)
    public ResponseEntity<String> receiveTwilio(
            @RequestParam(value = "From", required = false) String from,
            @RequestParam(value = "To", required = false) String to,
            @RequestParam(value = "Body", required = false) String body,
            @RequestParam(value = "MessageSid", required = false) String messageSid) {
        log.debug("Received Twilio SMS from={}", from);
        SmsWebhookRequest request = new SmsWebhookRequest();
        request.setFrom(from);
        request.setTo(to);
        request.setBody(body);
        request.setMessageSid(messageSid);
        smsMessengerService.processWebhook(request);
        // Twilio expects empty 200 TwiML or plain text
        return ResponseEntity.ok().contentType(MediaType.TEXT_XML).body("<?xml version=\"1.0\" encoding=\"UTF-8\"?><Response/>");
    }

    @GetMapping("/sms")
    public ResponseEntity<String> verify(
            @RequestParam(value = "verify_token", required = false) String token,
            @RequestParam(value = "challenge", required = false) String challenge) {
        if (smsMessengerService.verifyToken(token != null ? token : "")) {
            return ResponseEntity.ok(challenge != null ? challenge : "ok");
        }
        return ResponseEntity.status(403).body("Forbidden");
    }
}
