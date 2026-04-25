package com.omnichannel.shared.util;

import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;

public final class SlugUtils {

    private static final Pattern NON_LATIN = Pattern.compile("[^\\w-]");
    private static final Pattern WHITESPACE = Pattern.compile("\\s+");
    private static final Pattern MULTIPLE_DASHES = Pattern.compile("-{2,}");
    private static final Pattern LEADING_TRAILING_DASHES = Pattern.compile("^-|-$");

    private SlugUtils() {}

    public static String toSlug(String input) {
        if (input == null || input.isBlank()) {
            return "";
        }

        String result = input.toLowerCase(Locale.ROOT);

        // Replace Vietnamese characters
        result = replaceVietnamese(result);

        // Normalize unicode (decompose accents)
        result = Normalizer.normalize(result, Normalizer.Form.NFD);

        // Replace whitespace with dashes
        result = WHITESPACE.matcher(result).replaceAll("-");

        // Remove non-latin characters
        result = NON_LATIN.matcher(result).replaceAll("");

        // Collapse multiple dashes
        result = MULTIPLE_DASHES.matcher(result).replaceAll("-");

        // Remove leading/trailing dashes
        result = LEADING_TRAILING_DASHES.matcher(result).replaceAll("");

        return result;
    }

    private static String replaceVietnamese(String input) {
        String result = input;
        // Mapping pairs: index 0 is source chars string, index 1 is replacement
        String[][] pairs = {
                {"àáảãạăắằẳẵặâấầẩẫậ", "a"},
                {"èéẻẽẹêếềểễệ", "e"},
                {"ìíỉĩị", "i"},
                {"òóỏõọôốồổỗộơớờởỡợ", "o"},
                {"ùúủũụưứừửữự", "u"},
                {"ỳýỷỹỵ", "y"},
                {"đ", "d"}
        };
        for (String[] pair : pairs) {
            for (char c : pair[0].toCharArray()) {
                result = result.replace(String.valueOf(c), pair[1]);
            }
        }
        return result;
    }
}
