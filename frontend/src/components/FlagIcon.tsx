import React, { useState, useEffect } from 'react';
import { getRestCountriesFlagUrl } from '../lib/restcountries-service';

interface FlagIconProps {
  countryCode: string;
  countryName: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * FlagIcon Component - Displays country flags as SVG images
 * 
 * This component solves the Windows emoji flag issue by using SVG images
 * instead of emoji flags. It uses a multi-layer fallback strategy:
 * 
 * 1. Primary: flagcdn.com (fast, reliable, free)
 * 2. Fallback 1: REST Countries CDN (official, no auth required)
 * 3. Fallback 2: Placeholder with country code
 * 
 * Features:
 * - Automatic fallback on image load errors
 * - Lazy loading for performance
 * - Accessible alt text
 * - Windows-compatible (shows SVG icons, not emoji letters like "GH", "NG")
 */
export const FlagIcon: React.FC<FlagIconProps> = ({ 
  countryCode, 
  countryName, 
  size = 'md',
  className = '' 
}) => {
  const [imageSource, setImageSource] = useState<'primary' | 'fallback1' | 'fallback2'>('primary');
  const [hasError, setHasError] = useState(false);

  // Reset fallback state when countryCode changes
  useEffect(() => {
    setImageSource('primary');
    setHasError(false);
  }, [countryCode]);

  const sizeClasses = {
    sm: 'w-4 h-3',
    md: 'w-5 h-4',
    lg: 'w-6 h-5'
  };

  const lowerCode = countryCode.toLowerCase();
  
  // Define image sources with fallback chain
  const imageSources = {
    primary: `https://flagcdn.com/${lowerCode}.svg`,
    fallback1: getRestCountriesFlagUrl(countryCode, 'w320', 'svg'),
    fallback2: null // Will show placeholder
  };

  const handleImageError = () => {
    if (imageSource === 'primary') {
      // Try REST Countries CDN fallback
      setImageSource('fallback1');
      setHasError(false);
    } else if (imageSource === 'fallback1') {
      // All sources failed, show placeholder
      setImageSource('fallback2');
      setHasError(true);
    }
  };

  const handleImageLoad = () => {
    setHasError(false);
  };

  // If all image sources failed, show a placeholder with country code
  if (imageSource === 'fallback2' || hasError) {
    return (
      <span
        className={`inline-flex items-center justify-center shrink-0 rounded-[2px] border border-black/10 bg-muted text-[8px] font-medium ${sizeClasses[size]} ${className}`}
        title={countryName}
        aria-label={countryName}
      >
        {countryCode.toUpperCase()}
      </span>
    );
  }

  return (
    <img
      src={imageSources[imageSource]}
      alt={`${countryName} flag`}
      title={countryName}
      className={`inline-block shrink-0 rounded-[2px] border border-black/10 object-cover ${sizeClasses[size]} ${className}`}
      loading="lazy"
      onError={handleImageError}
      onLoad={handleImageLoad}
    />
  );
};
