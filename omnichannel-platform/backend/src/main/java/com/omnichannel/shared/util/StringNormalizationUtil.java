package com.omnichannel.shared.util;

import java.text.Normalizer;

/**
 * Utility class for normalizing Vietnamese text
 * Removes diacritical marks to support accent-insensitive search
 */
public class StringNormalizationUtil {

    private StringNormalizationUtil() {
    }

    /**
     * Removes Vietnamese diacritical marks (accents) from text
     * Example: "Nguyễn Hoàng Thành" -> "Nguyen Hoang Thanh"
     *
     * @param text the text to normalize
     * @return normalized text without diacritical marks
     */
    public static String removeDiacritics(String text) {
        if (text == null || text.isBlank()) {
            return text;
        }

        // Normalize to NFD (decomposed form) - separates base characters from diacritical marks
        String nfd = Normalizer.normalize(text, Normalizer.Form.NFD);
        
        // Remove combining diacritical marks (category Mn)
        return nfd.replaceAll("\\p{Mn}+", "");
    }

    /**
     * Checks if text matches query ignoring diacritics and case
     * Example: removeDiacritics("Hoàng") matches query "Hoan"
     *
     * @param text the text to check
     * @param query the search query
     * @return true if normalized text contains normalized query
     */
    public static boolean matchesIgnoringDiacritics(String text, String query) {
        if (text == null || query == null) {
            return false;
        }
        
        String normalizedText = removeDiacritics(text).toLowerCase();
        String normalizedQuery = removeDiacritics(query).toLowerCase();
        
        return normalizedText.contains(normalizedQuery);
    }
}
