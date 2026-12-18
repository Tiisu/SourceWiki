/**
 * REST Countries API Service
 * 
 * Provides integration with REST Countries API for country data and flags.
 * API Documentation: https://restcountries.com/docs/countries
 * 
 * Features:
 * - Country data fetching with rich metadata (90+ fields)
 * - Flag CDN integration (no API key needed)
 * - Response caching to stay within quota limits
 * - Rate limiting: 20 requests per 10 seconds
 */

const REST_COUNTRIES_BASE_URL = 'https://api.restcountries.com/countries/v5';
const REST_COUNTRIES_FLAG_CDN = 'https://flags.restcountries.com/v5';
const API_KEY = import.meta.env.VITE_REST_COUNTRIES_API_KEY;

// Cache for country data to minimize API calls
const countryCache = new Map<string, { data: any; timestamp: number }>();
const CACHE_DURATION = 1000 * 60 * 60 * 24; // 24 hours

/**
 * Get flag SVG URL from REST Countries CDN (no authentication required)
 * @param countryCode - ISO 3166-1 alpha-2 country code (e.g., "GH", "NG")
 * @param width - Width of the flag image (w160, w320, w640, w1280, w2560)
 * @param format - Image format (svg, png, jpg, gif)
 * @returns URL to the flag image
 */
export const getRestCountriesFlagUrl = (
  countryCode: string,
  width: 'w160' | 'w320' | 'w640' | 'w1280' | 'w2560' = 'w320',
  format: 'svg' | 'png' | 'jpg' | 'gif' = 'svg'
): string => {
  const lowerCode = countryCode.toLowerCase();
  
  if (format === 'svg') {
    return `${REST_COUNTRIES_FLAG_CDN}/svg/${lowerCode}.svg`;
  }
  
  return `${REST_COUNTRIES_FLAG_CDN}/${width}/${lowerCode}.${format}`;
};

/**
 * Fetch country data from REST Countries API
 * @param countryCode - ISO 3166-1 alpha-2 country code
 * @param responseFields - Comma-separated list of fields to include in response
 * @returns Country data object
 */
export const fetchCountryData = async (
  countryCode: string,
  responseFields?: string
): Promise<any> => {
  if (!API_KEY) {
    console.warn('REST Countries API key not configured. Country data API will not work. Flag CDN still available.');
    return null;
  }

  // Check cache first
  const cacheKey = `${countryCode}-${responseFields || 'all'}`;
  const cached = countryCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data;
  }

  try {
    const upperCode = countryCode.toUpperCase();
    let url = `${REST_COUNTRIES_BASE_URL}/alpha/${upperCode}`;
    
    const params = new URLSearchParams();
    if (responseFields) {
      params.append('response_fields', responseFields);
    }
    
    if (params.toString()) {
      url += `?${params.toString()}`;
    }

    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`REST Countries API error: ${response.status}`);
    }

    const result = await response.json();
    const countryData = result.data;

    // Cache the response
    countryCache.set(cacheKey, {
      data: countryData,
      timestamp: Date.now(),
    });

    return countryData;
  } catch (error) {
    console.error('Error fetching country data from REST Countries API:', error);
    return null;
  }
};

/**
 * Fetch multiple countries data
 * @param countryCodes - Array of ISO 3166-1 alpha-2 country codes
 * @param responseFields - Comma-separated list of fields to include in response
 * @returns Array of country data objects
 */
export const fetchMultipleCountries = async (
  countryCodes: string[],
  responseFields?: string
): Promise<any[]> => {
  if (!API_KEY) {
    console.warn('REST Countries API key not configured.');
    return [];
  }

  try {
    const upperCodes = countryCodes.map(code => code.toUpperCase()).join(',');
    let url = `${REST_COUNTRIES_BASE_URL}?codes.alpha_2=${upperCodes}`;
    
    const params = new URLSearchParams();
    if (responseFields) {
      params.append('response_fields', responseFields);
    }
    params.append('limit', '100');
    
    url += `&${params.toString()}`;

    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`REST Countries API error: ${response.status}`);
    }

    const result = await response.json();
    return result.data?.objects || [];
  } catch (error) {
    console.error('Error fetching multiple countries from REST Countries API:', error);
    return [];
  }
};

/**
 * Search countries by name
 * @param query - Search query
 * @param responseFields - Comma-separated list of fields to include in response
 * @param limit - Maximum number of results (default: 25, max: 100)
 * @returns Array of matching countries
 */
export const searchCountries = async (
  query: string,
  responseFields?: string,
  limit: number = 25
): Promise<any[]> => {
  if (!API_KEY) {
    console.warn('REST Countries API key not configured.');
    return [];
  }

  try {
    let url = `${REST_COUNTRIES_BASE_URL}/name?q=${encodeURIComponent(query)}`;
    
    const params = new URLSearchParams();
    if (responseFields) {
      params.append('response_fields', responseFields);
    }
    params.append('limit', String(Math.min(limit, 100)));
    
    url += `&${params.toString()}`;

    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`REST Countries API error: ${response.status}`);
    }

    const result = await response.json();
    return result.data?.objects || [];
  } catch (error) {
    console.error('Error searching countries from REST Countries API:', error);
    return [];
  }
};

/**
 * Clear the country data cache
 */
export const clearCountryCache = (): void => {
  countryCache.clear();
};

/**
 * Check if REST Countries API is configured
 */
export const isRestCountriesApiConfigured = (): boolean => {
  return !!API_KEY;
};
