package com.omnichannel.domain.chatbot.entity;

public enum BotDataSourceType {
    URL,         // crawl a web page or website
    TEXT,        // manually entered text / markdown
    FILE,        // uploaded file
    API_JSON,    // fetch JSON data from an external REST API
    REMOTE_FILE  // read files from a remote server (SFTP / FTP / FTPS)
}
