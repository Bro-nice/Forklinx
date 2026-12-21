interface BrandMarkProps {
  className?: string;
}

/**
 * Vector SVG recreation of the forklinx white-trident-on-teal emblem.
 * Stays razor-sharp at every browser zoom level and pixel density.
 */
export function BrandMark({ className = 'h-8 w-8' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      width="32"
      height="32"
      role="img"
      aria-label="forklinx logo"
      shapeRendering="geometricPrecision"
      className={`shrink-0 rounded-[22%] shadow-sm shadow-black/40 ring-1 ring-teal-300/35 ${className}`}
    >
      <rect width="100" height="100" fill="#034255" />
      <rect
        x="0.5"
        y="0.5"
        width="99"
        height="99"
        fill="none"
        stroke="rgba(153, 246, 228, 0.14)"
        strokeWidth="1"
      />
      <g fill="#f4f7f8">
        {/* Center stem & upward arrowhead */}
        <path d="M46 100V28.5H39.5L50 11.5L60.5 28.5H54V100Z" />
        {/* Fork bowl connecting both side tines cleanly into the stem */}
        <path d="M50 76.5C37.5 76.5 31 66.5 31 53.5C31 44 29 38.5 24 35.5L28 29.2C36 33.8 39 41.5 39 53.5C39 62.5 42.5 68.5 50 68.5C57.5 68.5 61 62.5 61 53.5C61 41.5 64 33.8 72 29.2L76 35.5C71 38.5 69 44 69 53.5C69 66.5 62.5 76.5 50 76.5Z" />
        {/* Left outward arrowhead */}
        <path d="M16.5 24L35.8 25.5L22.5 42.5Z" />
        {/* Right outward arrowhead */}
        <path d="M83.5 24L64.2 25.5L77.5 42.5Z" />
      </g>
    </svg>
  );
}
