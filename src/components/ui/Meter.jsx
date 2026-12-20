export default function Meter({ value, label, size }) {
  const percent = Math.max(0, Math.min(parseFloat(value) || 0, 100));
  return (
    <div
      className={`meter ${size ? `meter--${size}` : ""}`}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <div className="meter__fill" style={{ width: `${percent}%` }} />
    </div>
  );
}
