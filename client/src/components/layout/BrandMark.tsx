import React from 'react';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-7 h-7',
  md: 'w-8 h-8',
  lg: 'w-11 h-11',
};

/**
 * Solis — sculpted geometric "S" monogram with a diagonal split-charge seam.
 * Built with 180° rotational symmetry around (16, 16) on a 32x32 grid.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({ size = 'md', className = '' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={`${SIZE_MAP[size]} shrink-0 ${className}`}
  >
    <rect width="32" height="32" rx="8" fill="#0D7A52" />
    {/* Upper solar ribbon */}
    <path
      d="M23.8 6.5H11.6L8.2 9.9V13.6L11.6 17H14.1L16.1 13.4H11.8V10.1H21.9L23.8 6.5Z"
      fill="#FFFFFF"
    />
    {/* Lower kinetic ribbon (180° mirror across the split-charge seam) */}
    <path
      d="M8.2 25.5H20.4L23.8 22.1V18.4L20.4 15H17.9L15.9 18.6H20.2V21.9H10.1L8.2 25.5Z"
      fill="#FFFFFF"
    />
  </svg>
);
