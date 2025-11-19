import {
  timestampToDate,
  dateToTimestamp,
  getMinutesAgo,
  formatTimestamp,
  isValidTimestamp,
} from './date.utils';

describe('Date Utils', () => {
  describe('timestampToDate', () => {
    it('should convert timestamp to Date', () => {
      const timestamp = 1700000000000;
      const result = timestampToDate(timestamp);
      expect(result).toBeInstanceOf(Date);
      expect(result.getTime()).toBe(timestamp);
    });
  });

  describe('dateToTimestamp', () => {
    it('should convert Date to timestamp', () => {
      const date = new Date(1700000000000);
      const result = dateToTimestamp(date);
      expect(result).toBe(1700000000000);
    });
  });

  describe('getMinutesAgo', () => {
    it('should return timestamp from minutes ago', () => {
      const now = Date.now();
      const fiveMinutesAgo = getMinutesAgo(5);
      const expected = now - 5 * 60 * 1000;

      // Allow 100ms tolerance for test execution time
      expect(Math.abs(fiveMinutesAgo - expected)).toBeLessThan(100);
    });

    it('should return current time for 0 minutes', () => {
      const now = Date.now();
      const result = getMinutesAgo(0);
      expect(Math.abs(result - now)).toBeLessThan(100);
    });
  });

  describe('formatTimestamp', () => {
    it('should format timestamp to ISO string', () => {
      const timestamp = 1700000000000;
      const result = formatTimestamp(timestamp);
      expect(result).toBe(new Date(timestamp).toISOString());
    });
  });

  describe('isValidTimestamp', () => {
    it('should return true for valid timestamp', () => {
      const validTimestamp = Date.now();
      expect(isValidTimestamp(validTimestamp)).toBe(true);
    });

    it('should return false for negative timestamp', () => {
      expect(isValidTimestamp(-1)).toBe(false);
    });

    it('should return false for zero', () => {
      expect(isValidTimestamp(0)).toBe(false);
    });

    it('should return true for timestamp up to 1 day in future', () => {
      const futureTimestamp = Date.now() + 86400000; // 1 day
      expect(isValidTimestamp(futureTimestamp)).toBe(true);
    });

    it('should return false for timestamp more than 1 day in future', () => {
      const farFutureTimestamp = Date.now() + 86400001;
      expect(isValidTimestamp(farFutureTimestamp)).toBe(false);
    });
  });
});
