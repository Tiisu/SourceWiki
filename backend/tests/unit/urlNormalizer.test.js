import { normalizeUrl, areUrlsEquivalent } from '../../src/utils/urlNormalizer.js';

describe('URL Normalizer', () => {
  describe('normalizeUrl', () => {
    it('should lowercase the host', () => {
      expect(normalizeUrl('https://EXAMPLE.COM/path')).toBe('https://example.com/path');
      expect(normalizeUrl('https://Example.Com/Path')).toBe('https://example.com/Path');
    });

    it('should remove trailing slash from pathname', () => {
      expect(normalizeUrl('https://example.com/path/')).toBe('https://example.com/path');
      expect(normalizeUrl('https://example.com/path/to/page/')).toBe('https://example.com/path/to/page');
    });

    it('should keep single slash for root path', () => {
      expect(normalizeUrl('https://example.com/')).toBe('https://example.com/');
      expect(normalizeUrl('https://example.com')).toBe('https://example.com/');
    });

    it('should remove utm tracking parameters', () => {
      const url = 'https://example.com/article?utm_source=twitter&utm_medium=social&utm_campaign=promo';
      expect(normalizeUrl(url)).toBe('https://example.com/article');
    });

    it('should remove fbclid and gclid parameters', () => {
      const url = 'https://example.com/page?fbclid=12345&gclid=67890';
      expect(normalizeUrl(url)).toBe('https://example.com/page');
    });

    it('should preserve non-tracking query parameters', () => {
      const url = 'https://example.com/search?q=test&page=2&utm_source=google';
      expect(normalizeUrl(url)).toBe('https://example.com/search?page=2&q=test');
    });

    it('should sort query parameters alphabetically', () => {
      const url = 'https://example.com/page?z=1&a=2&m=3';
      expect(normalizeUrl(url)).toBe('https://example.com/page?a=2&m=3&z=1');
    });

    it('should preserve URL fragments', () => {
      const url = 'https://example.com/page#section';
      expect(normalizeUrl(url)).toBe('https://example.com/page#section');
    });

    it('should handle complex URLs correctly', () => {
      const url = 'https://EXAMPLE.com/Article/Path/?utm_source=fb&id=123&fbclid=abc#intro';
      expect(normalizeUrl(url)).toBe('https://example.com/Article/Path?id=123#intro');
    });

    it('should preserve path case sensitivity', () => {
      expect(normalizeUrl('https://example.com/Article/Title')).toBe('https://example.com/Article/Title');
      expect(normalizeUrl('https://example.com/article/title')).toBe('https://example.com/article/title');
    });

    it('should throw error for invalid URLs', () => {
      expect(() => normalizeUrl('not a url')).toThrow('Invalid URL');
      expect(() => normalizeUrl('example.com')).toThrow('Invalid URL');
      expect(() => normalizeUrl('')).toThrow('URL must be a non-empty string');
      expect(() => normalizeUrl(null)).toThrow('URL must be a non-empty string');
      expect(() => normalizeUrl(undefined)).toThrow('URL must be a non-empty string');
    });

    it('should handle URLs with ports', () => {
      expect(normalizeUrl('https://example.com:8080/path')).toBe('https://example.com:8080/path');
    });

    it('should handle URLs with authentication', () => {
      expect(normalizeUrl('https://user:pass@example.com/path')).toBe('https://user:pass@example.com/path');
    });

    it('should handle URLs without paths', () => {
      expect(normalizeUrl('https://example.com')).toBe('https://example.com/');
      expect(normalizeUrl('https://example.com?q=test')).toBe('https://example.com/?q=test');
    });

    it('should normalize subdomains correctly', () => {
      expect(normalizeUrl('https://WWW.EXAMPLE.COM/path')).toBe('https://www.example.com/path');
      expect(normalizeUrl('https://Blog.Example.Com/article')).toBe('https://blog.example.com/article');
    });
  });

  describe('areUrlsEquivalent', () => {
    it('should return true for equivalent URLs', () => {
      expect(areUrlsEquivalent(
        'https://example.com/article',
        'https://EXAMPLE.COM/article'
      )).toBe(true);

      expect(areUrlsEquivalent(
        'https://example.com/article/',
        'https://example.com/article'
      )).toBe(true);

      expect(areUrlsEquivalent(
        'https://example.com/article?utm_source=twitter',
        'https://example.com/article'
      )).toBe(true);

      expect(areUrlsEquivalent(
        'https://example.com/article?b=2&a=1',
        'https://example.com/article?a=1&b=2'
      )).toBe(true);
    });

    it('should return false for different URLs', () => {
      expect(areUrlsEquivalent(
        'https://example.com/article',
        'https://example.com/Article'
      )).toBe(false);

      expect(areUrlsEquivalent(
        'https://example.com/article',
        'https://example.com/other'
      )).toBe(false);

      expect(areUrlsEquivalent(
        'https://example.com/article?page=1',
        'https://example.com/article?page=2'
      )).toBe(false);
    });

    it('should return false for invalid URLs', () => {
      expect(areUrlsEquivalent('invalid', 'https://example.com')).toBe(false);
      expect(areUrlsEquivalent('https://example.com', 'invalid')).toBe(false);
      expect(areUrlsEquivalent('invalid1', 'invalid2')).toBe(false);
    });

    it('should handle real-world duplicate scenarios', () => {
      // Same article, different tracking
      expect(areUrlsEquivalent(
        'https://example.com/news/article?utm_source=facebook&utm_campaign=share',
        'https://example.com/news/article?ref=twitter'
      )).toBe(true);

      // Same article, different case in domain
      expect(areUrlsEquivalent(
        'https://EXAMPLE.COM/News/Article',
        'https://example.com/News/Article'
      )).toBe(true);

      // Different articles on same domain
      expect(areUrlsEquivalent(
        'https://example.com/article1',
        'https://example.com/article2'
      )).toBe(false);
    });
  });
});
