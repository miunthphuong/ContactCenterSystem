package com.omnichannel.domain.chatbot.service;

import com.jcraft.jsch.*;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.net.ftp.FTPClient;
import org.apache.commons.net.ftp.FTPFile;
import org.apache.commons.net.ftp.FTPReply;
import org.apache.commons.net.ftp.FTPSClient;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.springframework.stereotype.Component;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

/**
 * Handles SFTP/FTP/FTPS file listing and download for the REMOTE_FILE data source type.
 */
@Slf4j
@Component
public class RemoteFileReader {

    private static final int CONNECT_TIMEOUT_MS = 15_000;
    private static final Set<String> SUPPORTED_EXTENSIONS = Set.of(
            ".txt", ".md", ".csv", ".json", ".pdf", ".docx"
    );

    /** Result of reading a remote directory – list of (filename -> extractedText). */
    public record RemoteFiles(List<RemoteFile> files, String errorMessage, boolean success) {}
    public record RemoteFile(String name, String text) {}

    // ── SFTP ─────────────────────────────────────────────────────────────────

    /**
     * Configures JSch session with either SSH key or password auth.
     * keyContent: PEM/OpenSSH private key text (e.g. -----BEGIN OPENSSH PRIVATE KEY-----...)
     */
    private Session buildSftpSession(JSch jsch, String host, int port, String user,
                                      String password, String keyContent) throws JSchException {
        if (keyContent != null && !keyContent.isBlank()) {
            byte[] keyBytes = keyContent.trim().getBytes(StandardCharsets.UTF_8);
            jsch.addIdentity("remote-key", keyBytes, null, null);
        }
        Session session = jsch.getSession(user, host, port);
        if (keyContent != null && !keyContent.isBlank()) {
            session.setConfig("PreferredAuthentications", "publickey");
        } else {
            session.setPassword(password);
        }
        Properties config = new Properties();
        config.put("StrictHostKeyChecking", "no");
        session.setConfig(config);
        session.setTimeout(CONNECT_TIMEOUT_MS);
        return session;
    }

    public RemoteFiles readSftp(String host, int port, String user, String password, String keyContent, String remotePath) {
        Session session = null;
        ChannelSftp sftp = null;
        try {
            JSch jsch = new JSch();
            session = buildSftpSession(jsch, host, port, user, password, keyContent);
            session.connect(CONNECT_TIMEOUT_MS);

            Channel channel = session.openChannel("sftp");
            channel.connect(CONNECT_TIMEOUT_MS);
            sftp = (ChannelSftp) channel;

            String path = remotePath == null || remotePath.isBlank() ? "." : remotePath;
            Vector<ChannelSftp.LsEntry> entries = sftp.ls(path);
            List<RemoteFile> files = new ArrayList<>();
            for (ChannelSftp.LsEntry entry : entries) {
                String name = entry.getFilename();
                if (!isSupportedFile(name)) continue;
                try (InputStream in = sftp.get(path.endsWith("/") ? path + name : path + "/" + name)) {
                    String text = extractText(name, in);
                    if (text != null && !text.isBlank()) {
                        files.add(new RemoteFile(name, text));
                    }
                } catch (Exception e) {
                    log.warn("[RemoteFile] SFTP skip {}: {}", name, e.getMessage());
                }
            }
            return new RemoteFiles(files, null, true);
        } catch (Exception e) {
            log.error("[RemoteFile] SFTP error {}@{}:{}{}: {}", user, host, port, remotePath, e.getMessage());
            return new RemoteFiles(List.of(), e.getMessage(), false);
        } finally {
            if (sftp != null) { sftp.disconnect(); }
            if (session != null) { session.disconnect(); }
        }
    }

    /** Quick connection test – only connects and lists the directory, no file downloads. */
    public RemoteFiles testSftp(String host, int port, String user, String password, String keyContent, String remotePath) {
        Session session = null;
        ChannelSftp sftp = null;
        try {
            JSch jsch = new JSch();
            session = buildSftpSession(jsch, host, port, user, password, keyContent);
            session.connect(CONNECT_TIMEOUT_MS);

            Channel channel = session.openChannel("sftp");
            channel.connect(CONNECT_TIMEOUT_MS);
            sftp = (ChannelSftp) channel;

            String path = remotePath == null || remotePath.isBlank() ? "." : remotePath;
            Vector<ChannelSftp.LsEntry> entries = sftp.ls(path);
            long fileCount = entries.stream().filter(e -> isSupportedFile(e.getFilename())).count();
            List<String> names = entries.stream()
                    .filter(e -> isSupportedFile(e.getFilename()))
                    .map(ChannelSftp.LsEntry::getFilename)
                    .limit(10)
                    .toList();
            return new RemoteFiles(
                    names.stream().map(n -> new RemoteFile(n, "")).toList(),
                    "Kết nối thành công – tìm thấy " + fileCount + " file hỗ trợ",
                    true
            );
        } catch (Exception e) {
            return new RemoteFiles(List.of(), e.getMessage(), false);
        } finally {
            if (sftp != null) { sftp.disconnect(); }
            if (session != null) { session.disconnect(); }
        }
    }

    // ── FTP / FTPS ────────────────────────────────────────────────────────────

    public RemoteFiles readFtp(String host, int port, String user, String password, String remotePath, boolean tls) {
        FTPClient client = tls ? new FTPSClient("TLS") : new FTPClient();
        try {
            client.setConnectTimeout(CONNECT_TIMEOUT_MS);
            client.connect(host, port);
            int reply = client.getReplyCode();
            if (!FTPReply.isPositiveCompletion(reply)) {
                throw new IOException("FTP connect refused: " + reply);
            }
            if (!client.login(user, password)) {
                throw new IOException("FTP login failed");
            }
            client.enterLocalPassiveMode();
            client.setFileType(FTPClient.BINARY_FILE_TYPE);

            String path = remotePath == null || remotePath.isBlank() ? "/" : remotePath;
            FTPFile[] entries = client.listFiles(path);
            List<RemoteFile> files = new ArrayList<>();
            for (FTPFile entry : entries) {
                String name = entry.getName();
                if (!entry.isFile() || !isSupportedFile(name)) continue;
                try (InputStream in = client.retrieveFileStream(path.endsWith("/") ? path + name : path + "/" + name)) {
                    if (in == null) continue;
                    String text = extractText(name, in);
                    client.completePendingCommand();
                    if (text != null && !text.isBlank()) {
                        files.add(new RemoteFile(name, text));
                    }
                } catch (Exception e) {
                    log.warn("[RemoteFile] FTP skip {}: {}", name, e.getMessage());
                }
            }
            return new RemoteFiles(files, null, true);
        } catch (Exception e) {
            log.error("[RemoteFile] FTP error {}@{}:{}{}: {}", user, host, port, remotePath, e.getMessage());
            return new RemoteFiles(List.of(), e.getMessage(), false);
        } finally {
            try { if (client.isConnected()) { client.logout(); client.disconnect(); } } catch (Exception ignored) {}
        }
    }

    public RemoteFiles testFtp(String host, int port, String user, String password, String remotePath, boolean tls) {
        FTPClient client = tls ? new FTPSClient("TLS") : new FTPClient();
        try {
            client.setConnectTimeout(CONNECT_TIMEOUT_MS);
            client.connect(host, port);
            int reply = client.getReplyCode();
            if (!FTPReply.isPositiveCompletion(reply)) {
                throw new IOException("FTP connect refused: " + reply);
            }
            if (!client.login(user, password)) {
                throw new IOException("FTP login failed");
            }
            client.enterLocalPassiveMode();
            String path = remotePath == null || remotePath.isBlank() ? "/" : remotePath;
            FTPFile[] entries = client.listFiles(path);
            long fileCount = Arrays.stream(entries).filter(f -> f.isFile() && isSupportedFile(f.getName())).count();
            List<String> names = Arrays.stream(entries)
                    .filter(f -> f.isFile() && isSupportedFile(f.getName()))
                    .map(FTPFile::getName)
                    .limit(10)
                    .toList();
            return new RemoteFiles(
                    names.stream().map(n -> new RemoteFile(n, "")).toList(),
                    "Kết nối thành công – tìm thấy " + fileCount + " file hỗ trợ",
                    true
            );
        } catch (Exception e) {
            return new RemoteFiles(List.of(), e.getMessage(), false);
        } finally {
            try { if (client.isConnected()) { client.logout(); client.disconnect(); } } catch (Exception ignored) {}
        }
    }

    // ── Dispatcher ────────────────────────────────────────────────────────────

    public RemoteFiles read(String protocol, String host, int port, String user, String password, String keyContent, String path) {
        return switch (protocol == null ? "SFTP" : protocol.toUpperCase()) {
            case "FTP"  -> readFtp(host, port, user, password, path, false);
            case "FTPS" -> readFtp(host, port, user, password, path, true);
            default     -> readSftp(host, port, user, password, keyContent, path);
        };
    }

    public RemoteFiles test(String protocol, String host, int port, String user, String password, String keyContent, String path) {
        return switch (protocol == null ? "SFTP" : protocol.toUpperCase()) {
            case "FTP"  -> testFtp(host, port, user, password, path, false);
            case "FTPS" -> testFtp(host, port, user, password, path, true);
            default     -> testSftp(host, port, user, password, keyContent, path);
        };
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private boolean isSupportedFile(String name) {
        if (name == null || name.startsWith(".")) return false;
        String lower = name.toLowerCase();
        return SUPPORTED_EXTENSIONS.stream().anyMatch(lower::endsWith);
    }

    public String extractText(String filename, InputStream in) {
        String lower = filename.toLowerCase();
        try {
            if (lower.endsWith(".pdf"))  return extractPdf(in);
            if (lower.endsWith(".docx")) return extractDocx(in);
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        } catch (Exception e) {
            log.warn("[RemoteFile] Cannot extract text from {}: {}", filename, e.getMessage());
            return null;
        }
    }

    private String extractPdf(InputStream in) throws Exception {
        try (PDDocument doc = PDDocument.load(in)) {
            return new PDFTextStripper().getText(doc);
        }
    }

    private String extractDocx(InputStream in) throws Exception {
        try (XWPFDocument doc = new XWPFDocument(in)) {
            StringBuilder sb = new StringBuilder();
            doc.getParagraphs().forEach(p -> sb.append(p.getText()).append("\n"));
            return sb.toString();
        }
    }
}
