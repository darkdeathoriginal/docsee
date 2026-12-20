/* Stacked containers on the quay. [x, y, width, paint] on a 600 x 760 sheet. */
const BOXES = [
  [-60, 620, 300, "#1f7553"],
  [248, 620, 300, "#b84a2b"],
  [556, 620, 300, "#d9dedb"],
  [-160, 500, 300, "#d9dedb"],
  [148, 500, 300, "#2f7f95"],
  [456, 500, 300, "#1f7553"],
  [-60, 380, 300, "#b84a2b"],
  [248, 380, 300, "#ffbf1f"],
  [-160, 260, 300, "#2f7f95"],
];

export default function YardArt() {
  return (
    <svg viewBox="0 0 600 760" aria-hidden="true">
      <defs>
        <pattern
          id="ribs"
          width="18"
          height="10"
          patternUnits="userSpaceOnUse"
        >
          <rect width="5" height="10" fill="#000" opacity="0.2" />
          <rect x="11" width="3" height="10" fill="#fff" opacity="0.14" />
        </pattern>
      </defs>
      {/* Spreader lowering onto the stack */}
      <path
        d="M330 0v226M466 0v226"
        stroke="#b9d3d9"
        strokeWidth="3"
        opacity="0.6"
      />
      <path d="M262 226h272v16H262z" fill="#ffbf1f" />
      <path d="M262 242h10v16h-10zM524 242h10v16h-10z" fill="#d99c00" />
      {BOXES.map(([x, y, w, paint]) => (
        <g key={`${x}-${y}`}>
          <rect x={x} y={y} width={w} height="114" fill={paint} />
          <rect x={x + 12} y={y + 12} width={w - 24} height="90" fill="url(#ribs)" />
          <path
            d={`M${x} ${y}h${w}v7h-${w}zM${x} ${y + 105}h${w}v9h-${w}z`}
            fill="#000"
            opacity="0.22"
          />
          <path
            d={`M${x} ${y}h12v114h-12zM${x + w - 12} ${y}h12v114h-12z`}
            fill="#000"
            opacity="0.1"
          />
        </g>
      ))}
      <rect y="734" width="600" height="26" fill="#072a33" />
    </svg>
  );
}
