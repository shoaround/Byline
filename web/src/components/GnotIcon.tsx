import React from "react";

interface GnotIconProps {
  size?: number;
  className?: string;
}

/**
 * Official GNOT token icon sourced from onbloc/gno-token-resource (gno-native/images/ugnot.svg).
 */
export const GnotIcon: React.FC<GnotIconProps> = ({ size = 14, className = "" }) => (
  <img
    src="/gnot.svg"
    alt="GNOT"
    width={size}
    height={size}
    className={`inline-block shrink-0 rounded-full ${className}`}
  />
);
