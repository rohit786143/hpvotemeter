import React from "react";

interface PartySymbolIconProps {
  partyTag?: string | null;
  className?: string;
}

/**
 * Clean vector SVG icons representing party election symbols for opinion poll boxes.
 */
export function PartySymbolIcon({ partyTag, className = "h-5 w-5" }: PartySymbolIconProps) {
  const code = (partyTag || "").toUpperCase().trim();

  // BJP - Official Lotus Logo
  if (code === "BJP") {
    return (
      <img
        src="/api/uploads/parties/bjp.jpg"
        alt="BJP"
        className={`${className} rounded-full object-contain`}
      />
    );
  }

  // INC - Official Hand Logo
  if (code === "INC" || code === "CONGRESS") {
    return (
      <img
        src="/api/uploads/parties/inc.png"
        alt="INC"
        className={`${className} rounded-full object-contain`}
      />
    );
  }

  // AAP - Official Aam Aadmi Party Logo
  if (code === "AAP") {
    return (
      <img
        src="/api/uploads/parties/aap.jpg"
        alt="AAP"
        className={`${className} rounded-full object-contain`}
      />
    );
  }

  // Devbhoomi Party - Himalayan Peaks & Sun (देवभूमि प्रतीक)
  if (code === "DP") {
    return (
      <svg viewBox="0 0 32 32" fill="none" className={className} aria-label="Devbhoomi Symbol">
        <circle cx="16" cy="9.5" r="3.2" fill="currentColor" />
        <path d="M5 24L13.5 12.5L18.5 19L21.5 15.5L27 24H5Z" fill="currentColor" />
      </svg>
    );
  }

  // Other / Independent - Ballot Star
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-label="Other Symbol">
      <path
        d="M16 5.5L19.1 11.8L26 12.8L21 17.7L22.2 24.6L16 21.3L9.8 24.6L11 17.7L6 12.8L12.9 11.8L16 5.5Z"
        fill="currentColor"
      />
    </svg>
  );
}
