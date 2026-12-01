interface Props {
  height?: number;
  className?: string;
}

/**
 * frogsonic: the upstream Orbit wordmark may not be used in a fork
 * (TRADEMARK.md), so the listen-together feature is shown as "Pond".
 */
export default function OrbitWordmark({ height = 14, className }: Props) {
  return (
    <span
      className={className}
      aria-hidden="true"
      style={{ fontSize: Math.round(height * 1.05), fontWeight: 700, lineHeight: 1, letterSpacing: '0.02em' }}
    >
      Pond
    </span>
  );
}
