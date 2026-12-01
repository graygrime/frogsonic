import React from 'react';

interface Props {
  className?: string;
  style?: React.CSSProperties;
  /** Kept for call-site compatibility with the upstream wordmark. */
  gradientIdSuffix?: string;
}

/** ASCII frog (art by VK). */
const FROG_LINES: readonly string[] = ["              _         _", "  __   ___.--'_`.     .'_`--.___   __", " ( _`.'. -   'o` )   ( 'o`   - .`.'_ )", " _\\.'_'      _.-'     `-._      `_`./_", "( \\`. )    //\\`         '/\\\\    ( .'/ )", " \\_`-'`---'\\\\__,       ,__//`---'`-'_/", "  \\`        `-\\         /-'        '/", "   `                               '   VK"];

/**
 * frogsonic: ASCII frog wordmark. Replaces the upstream Psysonic wordmark,
 * which may not be used in a modified fork (see TRADEMARK.md).
 */
export default function PsysonicLogo({ className, style }: Props) {
  const lineH = 11;
  return (
    <svg
      viewBox={`0 0 250 ${FROG_LINES.length * lineH + 2}`}
      xmlns="http://www.w3.org/2000/svg"
      style={style}
      className={className}
      aria-label="frogsonic"
      role="img"
    >
      <text
        x="0"
        y="0"
        fill="var(--accent, #a7c080)"
        fontFamily="ui-monospace, 'SF Mono', Menlo, Consolas, monospace"
        fontSize="10"
        xmlSpace="preserve"
      >
        {FROG_LINES.map((line, i) => (
          <tspan key={i} x="0" dy={i === 0 ? lineH : lineH}>{line}</tspan>
        ))}
      </text>
    </svg>
  );
}
