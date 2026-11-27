import React, { useState } from 'react';

interface BrandLogoProps {
  businessName: string;
  logoUrl?: string;
  inverted?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  businessName,
  logoUrl,
  inverted = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (logoUrl && !imgFailed) {
    return (
      <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
        <img
          src={logoUrl}
          alt={businessName}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-8 w-auto object-contain"
        />
        <span
          className={`font-display font-bold text-[17px] tracking-tight whitespace-nowrap ${
            inverted ? 'text-white' : 'text-[#102C54]'
          }`}
        >
          {businessName}
        </span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="32"
          height="32"
          rx="8"
          fill={inverted ? '#1677D2' : '#102C54'}
        />
        <circle
          cx="16"
          cy="16"
          r="8.5"
          stroke="#20B8CF"
          strokeWidth="2.2"
        />
        <path
          d="M16 11.5V20.5M11.5 16H20.5"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      <span
        className={`font-display font-bold text-[17px] tracking-tight whitespace-nowrap ${
          inverted ? 'text-white' : 'text-[#102C54]'
        }`}
      >
        {businessName}
      </span>
    </span>
  );
};
