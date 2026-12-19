import React, { useState } from "react";
export default function Chart({ factors }) {
  const [index, setIndex] = useState(0);
  function point(i, value) {
    const angle = ((i * 72 - 90) * Math.PI) / 180;
    return [
      100 + Math.cos(angle) * value * 0.76,
      100 + Math.sin(angle) * value * 0.76,
    ];
  }
  const complete = factors.every(factor => Number.isFinite(factor.value));
  const ring = (n) => factors.map((_, i) => point(i, n).join(",")).join(" ");
  return (
    <details>
      <summary>Inspect factor radar</summary>
      <svg
        viewBox="0 0 200 200"
        width="200"
        role="img"
        aria-label="Five factor radar. Select an axis below for its value."
      >
        {[25, 50, 75, 100].map((n) => (
          <polygon key={n} points={ring(n)} fill="none" stroke="#59675a" />
        ))}
        {complete && (
          <polygon
            points={factors
              .map((f, i) => point(i, f.value).join(","))
              .join(" ")}
            fill="#efaa5a44"
            stroke="#efaa5a"
          />
        )}
        {factors.map((f, i) => {
          const [x, y] = point(i, 100);
          const hasValue = Number.isFinite(f.value);
          const [cx, cy] = point(i, f.value ?? 0);
          return (
            <g key={f.name}>
              <line x1="100" y1="100" x2={x} y2={y} stroke="#778276" />
              {hasValue && <circle cx={cx} cy={cy} r={index === i ? 5 : 3.5} fill="#efaa5a">
                <title>{f.name}: {f.value}/100</title>
              </circle>}
              <text x={x} y={y} fill="white" textAnchor="middle">
                {i + 1}
              </text>
            </g>
          );
        })}
      </svg>
      {!complete && <p>Dots show available scores. Missing factors have no dot.</p>}
      <label>
        Axis
        <select
          value={index}
          onChange={(e) => setIndex(Number(e.target.value))}
        >
          {factors.map((f, i) => (
            <option key={f.name} value={i}>
              {i + 1}. {f.name}
            </option>
          ))}
        </select>
      </label>
      <p>
        {factors[index].value ?? "Unknown"} · {factors[index].reason}
      </p>
    </details>
  );
}
