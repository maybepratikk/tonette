import { paint } from "@/components/playground/colours";

const count = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Four places nobody has been, 90 square. */
export const photos = [
  {
    name: "The moon over the sea",
    art: (
      <>
        <defs>
          <linearGradient id="photo-a" x2="0" y2="1">
            <stop stopColor="#1a2745" />
            <stop offset="0.55" stopColor="#53688f" />
            <stop offset="0.6" stopColor="#c69a8c" />
          </linearGradient>
          <linearGradient id="photo-b" x2="0" y2="1">
            <stop stopColor="#6e7f9c" />
            <stop offset="1" stopColor="#16233c" />
          </linearGradient>
        </defs>
        <rect width="90" height="90" fill="url(#photo-a)" />
        <circle cx="58" cy="28" r="8.5" fill="#f5ead2" />
        <rect y="54" width="90" height="36" fill="url(#photo-b)" />
        {count(9).map((i) => (
          <rect
            key={i}
            x={58 - 3 - ((i * 5) % 7) - i * 0.6}
            y={56 + i * 3.6}
            width={7 + ((i * 5) % 9) + i}
            height="1.1"
            rx="0.5"
            fill="#f5ead2"
            opacity={0.9 - i * 0.08}
          />
        ))}
        <path d="M0 54L14 48 26 51 36 54Z" fill="#26314b" />
      </>
    ),
  },
  {
    name: "Dunes in the afternoon",
    art: (
      <>
        <defs>
          <linearGradient id="photo-c" x2="0" y2="1">
            <stop stopColor="#7fa9b8" />
            <stop offset="0.6" stopColor="#f0dcb8" />
          </linearGradient>
        </defs>
        <rect width="90" height="90" fill="url(#photo-c)" />
        <circle cx="24" cy="30" r="7" fill="#fff6e0" />
        <path d="M0 58Q20 44 40 52T90 46V90H0Z" fill="#e0ab6b" />
        <path d="M40 52Q58 60 90 46V90H52Q60 66 40 52Z" fill="#c4814a" />
        <path d="M0 72Q30 58 58 70T90 68V90H0Z" fill="#d99a58" />
        <path d="M58 70Q72 74 90 68V90H70Q72 78 58 70Z" fill="#a8623a" />
        <path
          d="M66 44.500V37M66 40H69V37.500M66 41.500H63.500V39"
          stroke={paint.pine}
          strokeWidth="1.3"
          fill="none"
          strokeLinecap="round"
        />
      </>
    ),
  },
  {
    name: "A cabin by a lake",
    art: (
      <>
        <defs>
          <linearGradient id="photo-d" x2="0" y2="1">
            <stop stopColor="#e7b79a" />
            <stop offset="0.5" stopColor="#f3dfc4" />
          </linearGradient>
        </defs>
        <rect width="90" height="90" fill="url(#photo-d)" />
        <path d="M0 50L22 22 36 38 50 18 74 44 90 34V58H0Z" fill="#7d8ca0" />
        <path
          d="M22 22L30 31 24 34 18 30ZM50 18L60 29 52 32 44 28Z"
          fill="#f4efe6"
        />
        <path
          d="M0 58V48L6 38 11 48 16 40 21 50 26 44 30 52 34 58ZM62 58L66 46 71 54 76 40 82 52 86 44 90 50V58Z"
          fill={paint.pine}
        />
        <rect x="42" y="50" width="13" height="8" fill="#5a3820" />
        <path d="M40 50.500L48.500 44 57 50.500Z" fill={paint.rust} />
        <rect x="47" y="52.500" width="3" height="3" fill="#ffd98a" />
        <rect y="58" width="90" height="32" fill="#8fa6ae" />
        <path
          d="M0 58H90L74 70 50 84 36 70 22 82 0 62Z"
          fill="#7d8ca0"
          opacity="0.6"
        />
        {count(6).map((i) => (
          <rect
            key={i}
            x={(i * 23) % 60}
            y={62 + i * 4.6}
            width={26 - i * 2}
            height="0.9"
            fill="#f3dfc4"
            opacity="0.6"
          />
        ))}
      </>
    ),
  },
  {
    name: "Lemons on a blue cloth",
    art: (
      <>
        <rect width="90" height="90" fill="#d8cfc0" />
        <rect y="46" width="90" height="44" fill={paint.sea} />
        {count(7).map((i) => (
          <path
            key={i}
            d={`M${i * 15 - 4} 46L${i * 19 - 18} 90`}
            stroke="#fff"
            strokeOpacity="0.16"
            strokeWidth="2.4"
          />
        ))}
        <ellipse cx="50" cy="71" rx="32" ry="5" fill="#0f2c3a" opacity="0.5" />
        <path d="M20 58H72Q70 74 46 74T20 58Z" fill="#efe9dd" />
        <path d="M46 74Q68 74 72 58H60Q60 70 46 74Z" fill="#c9c0b0" />
        {[
          [34, 52, -18],
          [50, 48, 14],
          [61, 54, 38],
        ].map(([x, y, turn]) => (
          <g key={x} transform={`translate(${x} ${y}) rotate(${turn})`}>
            <path
              d="M-12 0C-10-8-5-9 0-9S10-8 12 0C10 8 5 9 0 9S-10 8-12 0Z"
              fill="#e9b93f"
            />
            <path d="M-9-3C-6-7-2-7.500 2-7C-2-5-6-3-9-3Z" fill="#fbe49a" />
          </g>
        ))}
        <path d="M19 58A27 3.600 0 0 0 73 58Q46 64 19 58Z" fill="#fbf7ee" />
        <path d="M58 43Q64 34 72 36 70 44 58 43Z" fill={paint.moss} />
      </>
    ),
  },
];
