// The "continuous care" mark: a single unbroken line that opens as a loop,
// flattens into a heartbeat pulse, then curls back into a heart shape closing
// on itself — continuous, ongoing care. Sized by height; width follows the
// mark's natural (wide) aspect ratio so it isn't squeezed into a square.
export default function OpscareLogo({ height = 30, className = '' }) {
  const width = height * (270 / 100);
  return (
    <svg
      width={width}
      height={height}
      viewBox="60 75 270 100"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M110 150
           C 70 150, 60 100, 100 90
           C 130 82, 145 105, 150 120
           L 168 120 L 178 95 L 196 150 L 210 130 L 224 130
           C 232 112, 250 90, 275 92
           C 305 95, 310 130, 285 148
           C 265 162, 235 148, 224 130"
        fill="none"
        stroke="currentColor"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
