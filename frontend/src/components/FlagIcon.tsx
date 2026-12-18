import React from 'react';

interface FlagIconProps {
  countryCode: string;
  countryName: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const FlagIcon: React.FC<FlagIconProps> = ({ 
  countryCode, 
  countryName, 
  size = 'md',
  className = '' 
}) => {
  const sizeClasses = {
    sm: 'w-4 h-3',
    md: 'w-5 h-4',
    lg: 'w-6 h-5'
  };

  const lowerCode = countryCode.toLowerCase();
  
  return (
    <img
      src={`https://flagcdn.com/${lowerCode}.svg`}
      alt={countryName}
      title={countryName}
      className={`inline-block shrink-0 rounded-[2px] border border-black/10 object-cover ${sizeClasses[size]} ${className}`}
      loading="lazy"
    />
  );
};
