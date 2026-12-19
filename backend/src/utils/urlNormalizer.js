/**
 * URL normalization utility for duplicate detection
 * 
 * Normalizes URLs by:
 * - Lowercasing the host
 * - Removing trailing slash
 * - Removing common tracking parameters (utm_*, fbclid, etc.)
 * - Preserving path, query params, and fragment as-is (case-sensitive)
 */

// Common tracking parameters to remove
const TRACKING_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'fbclid',
  'gclid',
  'msclkid',
  'mc_cid',
  'mc_eid',
  '_ga',
  'ref',
  'referrer',
]);

/**
 * Normalize a URL for duplicate detection
 * @param {string} urlString - The URL to normalize
 * @returns {string} The normalized URL
 * @throws {Error} If the URL is invalid
 */
export const normalizeUrl = (urlString) => {
  if (!urlString || typeof urlString !== 'string') {
    throw new Error('URL must be a non-empty string');
  }

  try {
    const url = new URL(urlString.trim());

    // Lowercase the host (domain)
    url.host = url.host.toLowerCase();

    // Remove tracking parameters
    const searchParams = new URLSearchParams(url.search);
    for (const param of TRACKING_PARAMS) {
      searchParams.delete(param);
    }

    // Sort search parameters for consistent comparison
    const sortedParams = new URLSearchParams(
      Array.from(searchParams.entries()).sort(([a], [b]) => a.localeCompare(b))
    );

    url.search = sortedParams.toString();

    // Remove trailing slash from pathname (but keep '/' for root)
    if (url.pathname.length > 1 && url.pathname.endsWith('/')) {
      url.pathname = url.pathname.slice(0, -1);
    }

    return url.toString();
  } catch (error) {
    throw new Error(`Invalid URL: ${error.message}`);
  }
};

/**
 * Check if two URLs are equivalent after normalization
 * @param {string} url1 - First URL
 * @param {string} url2 - Second URL
 * @returns {boolean} True if URLs are equivalent
 */
export const areUrlsEquivalent = (url1, url2) => {
  try {
    return normalizeUrl(url1) === normalizeUrl(url2);
  } catch {
    return false;
  }
};
