import React from 'react';

interface WelloraLogoProps {
  size?: number;
  className?: string;
  variant?: 'current' | 'brand';
}

/**
 * WELLORA brand mark: centred head circle above two symmetrical wellness leaves
 * with curved inner vein cutouts. Supports inheriting currentColor or rendering
 * the official Deep Aubergine + Marigold dual-tone emblem.
 */
export const WelloraLogo: React.FC<WelloraLogoProps> = ({
  size = 20,
  className = 'text-white',
  variant = 'current',
}) => {
  if (variant === 'brand') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <circle cx="16" cy="6.2" r="3" fill="#EAAA00" />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M14.5 27.6C14.5 20.5 13.0 13.8 5.6 10.2C5.2 17.6 8.2 22.0 12.0 24.4L12.2 27.6H14.5ZM12.7 23.0C12.3 19.2 10.9 16.5 8.2 14.2C9.9 17.0 11.2 19.6 11.4 23.2L12.7 23.0Z"
          fill="#EAAA00"
        />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M17.5 27.6C17.5 20.5 19.0 13.8 26.4 10.2C26.8 17.6 23.8 22.0 20.0 24.4L19.8 27.6H17.5ZM19.3 23.0C19.7 19.2 21.1 16.5 23.8 14.2C22.1 17.0 20.8 19.6 20.6 23.2L19.3 23.0Z"
          fill="#E6E0F0"
        />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="16" cy="6.2" r="2.8" fill="currentColor" />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M14.5 27.6C14.5 20.5 13.0 13.8 5.6 10.2C5.2 17.6 8.2 22.0 12.0 24.4L12.2 27.6H14.5ZM12.7 23.0C12.3 19.2 10.9 16.5 8.2 14.2C9.9 17.0 11.2 19.6 11.4 23.2L12.7 23.0Z"
        fill="currentColor"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M17.5 27.6C17.5 20.5 19.0 13.8 26.4 10.2C26.8 17.6 23.8 22.0 20.0 24.4L19.8 27.6H17.5ZM19.3 23.0C19.7 19.2 21.1 16.5 23.8 14.2C22.1 17.0 20.8 19.6 20.6 23.2L19.3 23.0Z"
        fill="currentColor"
      />
    </svg>
  );
};
