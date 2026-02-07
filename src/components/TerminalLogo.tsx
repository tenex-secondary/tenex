import React from 'react';

interface TerminalLogoProps {
  className?: string;
  size?: number;
}

export const TerminalLogo: React.FC<TerminalLogoProps> = ({ className = '', size = 32 }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      width={size}
      height={size}
      role="img"
      aria-label="Tenex Logo"
      className={className}
    >
      {/* Background */}
      <rect x="0" y="0" width="100" height="100" rx="16" fill="black" />

      {/* Diagonal line */}
      <line
        x1="0"
        y1="100"
        x2="100"
        y2="0"
        stroke="white"
        strokeWidth="6"
      />
    </svg>
  );
};