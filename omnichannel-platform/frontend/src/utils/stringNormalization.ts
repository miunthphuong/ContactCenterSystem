/**
 * Utility for normalizing Vietnamese text
 * Removes diacritical marks (accents) to support accent-insensitive search
 */

/**
 * Removes Vietnamese diacritical marks (accents) from text
 * Example: "Nguyễn Hoàng Thành" -> "Nguyen Hoang Thanh"
 * 
 * @param text the text to normalize
 * @returns normalized text without diacritical marks
 */
export const removeDiacritics = (text: string | undefined | null): string => {
  if (!text) return '';
  
  // Normalize to NFD (decomposed form) - separates base characters from diacritical marks
  const nfd = text.normalize('NFD');
  
  // Remove combining diacritical marks (unicode category Mn)
  return nfd.replace(/[\u0300-\u036f]/g, '');
};

/**
 * Checks if text matches query ignoring diacritics and case
 * Example: removeDiacritics("Hoàng") matches query "Hoan"
 * 
 * @param text the text to check
 * @param query the search query
 * @returns true if normalized text contains normalized query
 */
export const matchesIgnoringDiacritics = (
  text: string | undefined | null,
  query: string | undefined | null
): boolean => {
  if (!text || !query) return false;
  
  const normalizedText = removeDiacritics(text).toLowerCase();
  const normalizedQuery = removeDiacritics(query).toLowerCase();
  
  return normalizedText.includes(normalizedQuery);
};

/**
 * Filters array of items by text field ignoring diacritics
 * Example: filterByTextIgnoringDiacritics(customers, 'Hoan', c => c.fullName)
 * 
 * @param items array of items to filter
 * @param query search query
 * @param textSelector function to extract text from item
 * @returns filtered array
 */
export const filterByTextIgnoringDiacritics = <T,>(
  items: T[],
  query: string | undefined | null,
  textSelector: (item: T) => string | undefined | null
): T[] => {
  if (!query) return items;
  return items.filter((item) => matchesIgnoringDiacritics(textSelector(item), query));
};
