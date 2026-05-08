import { useState, useEffect } from 'react';
import { getBrowserTimezone, getTimezoneOffset, TimezoneKey, TIMEZONE_OPTIONS } from '../utils/format';

const TIMEZONE_STORAGE_KEY = 'app_timezone_preference';

export function useTimezone() {
  const [timezone, setTimezoneState] = useState<string>(() => {
    // Try to load from localStorage
    const saved = localStorage.getItem(TIMEZONE_STORAGE_KEY);
    if (saved && saved in TIMEZONE_OPTIONS) {
      return saved;
    }
    // Fall back to browser timezone
    return getBrowserTimezone();
  });

  const setTimezone = (tz: string) => {
    if (tz in TIMEZONE_OPTIONS) {
      localStorage.setItem(TIMEZONE_STORAGE_KEY, tz);
      setTimezoneState(tz);
    }
  };

  const resetToSystemTimezone = () => {
    const browserTz = getBrowserTimezone();
    localStorage.removeItem(TIMEZONE_STORAGE_KEY);
    setTimezoneState(browserTz);
  };

  const getOffset = () => getTimezoneOffset(timezone);

  return {
    timezone,
    setTimezone,
    resetToSystemTimezone,
    getOffset,
    options: TIMEZONE_OPTIONS,
  };
}
