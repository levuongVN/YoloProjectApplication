import { useId } from "react";

export type LeafVisual = "healthy" | "early-blight" | "late-blight" | "septoria" | "yellow-leaf-curl" | "bacterial-spot" | "blurry";

// Adapted from references/tomatocare_ai_phase_2_frontend_demo.tsx.
export function LeafIllustration({ type = "healthy", className = "size-full", decorative = false }: {
  type?: LeafVisual;
  className?: string;
  decorative?: boolean;
}) {
  const id = useId();
  const filter = `leaf-blur-${id}`;
  const grid = `leaf-grid-${id}`;
  const isBlurry = type === 'blurry';

  return (
    <svg
      viewBox="0 0 320 220"
      className={className}
      role={decorative ? undefined : "img"}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : "Minh họa cấu trúc lá cà chua"}
      preserveAspectRatio="xMidYMid slice"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <filter id={filter} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="4.5" />
        </filter>
        <pattern id={grid} width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e2e8f0" strokeWidth="0.6" />
        </pattern>
      </defs>

      <rect width="320" height="220" fill={isBlurry ? '#e2e8f0' : '#f4f7f4'} />
      <rect width="320" height="220" fill={`url(#${grid})`} opacity="0.55" />

      <g filter={isBlurry ? `url(#${filter})` : undefined} opacity={isBlurry ? 0.78 : 1}>
        {/* Cuống lá */}
        <path
          d="M 48 168 Q 88 148 112 135"
          fill="none"
          stroke="#166534"
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Phiến lá cà chua dạng răng cưa */}
        <path
          d="M 108 137
             C 112 102, 134 72, 165 56
             C 180 49, 198 52, 210 42
             C 226 52, 245 48, 266 44
             C 262 66, 258 84, 244 98
             C 254 110, 248 128, 232 138
             C 234 156, 214 170, 192 172
             C 172 184, 144 178, 126 164
             C 114 156, 108 148, 108 137 Z"
          fill={type === 'yellow-leaf-curl' ? '#65a30d' : '#15803d'}
          stroke={type === 'yellow-leaf-curl' ? '#ca8a04' : '#14532d'}
          strokeWidth={type === 'yellow-leaf-curl' ? '4.5' : '2.5'}
          strokeLinejoin="round"
        />

        {/* Gân lá */}
        <path
          d="M 110 137 Q 180 96 258 50"
          fill="none"
          stroke="#86efac"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.7"
        />
        <path
          d="M 142 119 Q 152 88 172 68 M 168 103 Q 186 78 212 62 M 196 86 Q 216 74 238 66"
          fill="none"
          stroke="#86efac"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.55"
        />
        <path
          d="M 146 118 Q 168 136 184 156 M 176 100 Q 198 118 214 134 M 204 84 Q 222 96 234 108"
          fill="none"
          stroke="#86efac"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.55"
        />

        {type === 'late-blight' && (
          <g>
            <path
              d="M 178 102 C 194 92, 224 98, 236 118 C 242 134, 226 160, 202 164 C 180 166, 168 146, 170 124 Z"
              fill="#451a03"
              opacity="0.88"
            />
            <path
              d="M 176 105 C 192 98, 218 102, 228 118"
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="3"
              strokeDasharray="3 3"
              opacity="0.85"
            />
            <ellipse cx="148" cy="144" rx="18" ry="13" fill="#572408" opacity="0.82" />
            <ellipse cx="148" cy="144" rx="21" ry="16" fill="none" stroke="#a3e635" strokeWidth="2" opacity="0.45" />
          </g>
        )}

        {type === 'early-blight' && (
          <g>
            <g transform="translate(174, 118)">
              <circle r="19" fill="#facc15" opacity="0.45" />
              <circle r="14" fill="#78350f" />
              <circle r="9.5" fill="none" stroke="#b45309" strokeWidth="1.8" />
              <circle r="5" fill="none" stroke="#d97706" strokeWidth="1.5" />
            </g>
            <g transform="translate(216, 86)">
              <circle r="14" fill="#facc15" opacity="0.45" />
              <circle r="10" fill="#78350f" />
              <circle r="6" fill="none" stroke="#b45309" strokeWidth="1.5" />
            </g>
            <g transform="translate(148, 142)">
              <circle r="11" fill="#facc15" opacity="0.4" />
              <circle r="7.5" fill="#78350f" />
              <circle r="4" fill="none" stroke="#b45309" strokeWidth="1.2" />
            </g>
          </g>
        )}

        {type === 'septoria' && (
          <g>
            {[
              [152, 108, 6],
              [172, 92, 5.5],
              [188, 124, 6.5],
              [162, 138, 5.5],
              [206, 104, 6],
              [224, 82, 5],
              [212, 138, 5.5],
              [182, 152, 5],
              [140, 128, 4.5]
            ].map(([cx, cy, r], idx) => (
              <g key={idx}>
                <circle cx={cx} cy={cy} r={r} fill="#713f12" />
                <circle cx={cx} cy={cy} r={r * 0.55} fill="#e2e8f0" />
                <circle cx={cx} cy={cy} r={1.1} fill="#1e293b" />
              </g>
            ))}
          </g>
        )}

        {type === 'yellow-leaf-curl' && (
          <g>
            <ellipse cx="164" cy="108" rx="18" ry="11" fill="#fde047" opacity="0.6" />
            <ellipse cx="206" cy="94" rx="20" ry="12" fill="#fef08a" opacity="0.58" />
            <ellipse cx="192" cy="142" rx="16" ry="10" fill="#fde047" opacity="0.55" />
          </g>
        )}

        {type === 'bacterial-spot' && (
          <g>
            {[
              [232, 66, 3.2],
              [244, 78, 3.8],
              [226, 94, 3.5],
              [236, 114, 4],
              [218, 128, 3.2],
              [200, 150, 3.8],
              [184, 158, 3],
              [158, 92, 3.2],
              [168, 76, 3.5],
              [194, 70, 3]
            ].map(([cx, cy, r], idx) => (
              <g key={idx}>
                <circle cx={cx} cy={cy} r={r + 2} fill="#facc15" opacity="0.35" />
                <circle cx={cx} cy={cy} r={r} fill="#1c1917" />
              </g>
            ))}
          </g>
        )}

        {type === 'blurry' && (
          <g>
            <ellipse cx="185" cy="118" rx="26" ry="18" fill="#78350f" opacity="0.45" />
          </g>
        )}
      </g>

      {isBlurry && (
        <g transform="translate(16, 182)">
          <rect width="142" height="24" rx="6" fill="#0f172a" opacity="0.72" />
          <text x="10" y="16" fill="#f8fafc" fontSize="11" fontFamily="Be Vietnam Pro, sans-serif">
            Ảnh thiếu nét / Mờ
          </text>
        </g>
      )}
    </svg>
  );
}
