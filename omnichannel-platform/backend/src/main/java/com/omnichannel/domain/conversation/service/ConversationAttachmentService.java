package com.omnichannel.domain.conversation.service;

import com.omnichannel.domain.conversation.dto.AttachmentUploadResponse;
import com.omnichannel.domain.conversation.entity.AttachmentSettings;
import com.omnichannel.shared.exception.BusinessException;
import io.minio.BucketExistsArgs;
import io.minio.GetObjectArgs;
import io.minio.MakeBucketArgs;
import io.minio.MinioClient;
import io.minio.PutObjectArgs;
import io.minio.StatObjectArgs;
import io.minio.StatObjectResponse;
import io.minio.errors.ErrorResponseException;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ConversationAttachmentService {

    private final MinioClient minioClient;
    private final AttachmentSettingsService attachmentSettingsService;

    @Value("${app.storage.minio.bucket}")
    private String bucket;

    @Value("${app.upload.allowed-types}")
    private String allowedTypes;

    @PostConstruct
    void ensureBucketExists() {
        try {
            boolean exists = minioClient.bucketExists(BucketExistsArgs.builder().bucket(bucket).build());
            if (!exists) {
                minioClient.makeBucket(MakeBucketArgs.builder().bucket(bucket).build());
            }
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to initialize attachment bucket", ex);
        }
    }

    public List<AttachmentUploadResponse> upload(List<MultipartFile> files) {
        AttachmentSettings settings = attachmentSettingsService.loadSettingsEntity();
        validateBatch(files, settings);

        return files.stream().map(file -> uploadSingle(file, settings)).toList();
    }

    private AttachmentUploadResponse uploadSingle(MultipartFile file, AttachmentSettings settings) {
        validate(file);
        validateFileSize(file, settings);

        String originalFilename = file.getOriginalFilename() == null ? "attachment" : file.getOriginalFilename();
        String objectKey = UUID.randomUUID() + "-" + sanitizeFileName(originalFilename);
        String contentType = file.getContentType() == null ? MediaType.APPLICATION_OCTET_STREAM_VALUE : file.getContentType();

        try (InputStream inputStream = file.getInputStream()) {
            minioClient.putObject(
                    PutObjectArgs.builder()
                            .bucket(bucket)
                            .object(objectKey)
                            .stream(inputStream, file.getSize(), -1)
                            .contentType(contentType)
                            .build()
            );
        } catch (Exception ex) {
            throw new BusinessException("Failed to upload attachment");
        }

        return new AttachmentUploadResponse(
                objectKey,
                "/api/v1/conversations/attachments/" + URLEncoder.encode(objectKey, StandardCharsets.UTF_8),
                originalFilename,
                file.getSize(),
                contentType
        );
    }

    public ResponseEntity<InputStreamResource> download(String objectKey) {
        try {
            StatObjectResponse stat = minioClient.statObject(
                    StatObjectArgs.builder().bucket(bucket).object(objectKey).build()
            );
            InputStream inputStream = minioClient.getObject(
                    GetObjectArgs.builder().bucket(bucket).object(objectKey).build()
            );

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.parseMediaType(stat.contentType()));
            headers.setContentLength(stat.size());
                headers.setContentDisposition(
                    ContentDisposition.inline()
                        .filename(extractOriginalFileName(objectKey), StandardCharsets.UTF_8)
                        .build()
                );

            return ResponseEntity.ok()
                    .headers(headers)
                    .body(new InputStreamResource(inputStream));
        } catch (ErrorResponseException ex) {
            if ("NoSuchKey".equalsIgnoreCase(ex.errorResponse().code())) {
                return ResponseEntity.notFound().build();
            }
            throw new BusinessException("Failed to load attachment");
        } catch (Exception ex) {
            throw new BusinessException("Failed to load attachment");
        }
    }

    private void validate(MultipartFile file) {
        if (file.isEmpty()) {
            throw new BusinessException("Attachment is empty");
        }

        Set<String> allowedContentTypes = Arrays.stream(allowedTypes.split(","))
                .map(String::trim)
                .filter(value -> !value.isEmpty())
                .collect(Collectors.toSet());
        String contentType = file.getContentType();
        if (contentType == null || !allowedContentTypes.contains(contentType)) {
            throw new BusinessException("Unsupported attachment type");
        }
    }

    private void validateBatch(List<MultipartFile> files, AttachmentSettings settings) {
        if (files == null || files.isEmpty()) {
            throw new BusinessException("Please select at least one file");
        }

        if (files.size() > settings.getMaxFilesPerUpload()) {
            throw new BusinessException("You can upload at most " + settings.getMaxFilesPerUpload() + " files per upload");
        }
    }

    private void validateFileSize(MultipartFile file, AttachmentSettings settings) {
        long maxSizeBytes = settings.getMaxFileSizeMb().longValue() * 1024 * 1024;
        if (file.getSize() > maxSizeBytes) {
            throw new BusinessException("File exceeds the maximum size of " + settings.getMaxFileSizeMb() + " MB");
        }
    }

    private String sanitizeFileName(String fileName) {
        return fileName.replaceAll("[^a-zA-Z0-9._-]", "-");
    }

    private String extractOriginalFileName(String objectKey) {
        if (objectKey.length() <= 37 || objectKey.charAt(36) != '-') {
            return objectKey;
        }
        return objectKey.substring(37);
    }
}
