// Five grey stars with a gold layer clipped to the rating (supports halves)
export default function Stars({ value, size }: { value: number; size?: number }) {
  return (
    <span
      className="rating__stars"
      style={size ? { fontSize: size } : undefined}
      aria-hidden
    >
      ★★★★★
      <span
        className="rating__fill"
        style={{ width: `${Math.max(0, Math.min(100, (value / 5) * 100))}%` }}
      >
        ★★★★★
      </span>
    </span>
  );
}
