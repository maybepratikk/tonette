import { paint } from "@/components/playground/colours";

const SUITS = ["spade", "heart", "club", "diamond"] as const;
const RANKS = [
  "A",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
];

/** A card from 0 to 51. */
export const cardOf = (card: number) => ({
  suit: SUITS[Math.floor(card / 13)],
  rank: RANKS[card % 13],
});

export const cardName = (card: number) => {
  const { suit, rank } = cardOf(card);
  const name = { A: "Ace", J: "Jack", Q: "Queen", K: "King" }[rank] ?? rank;
  return `${name} of ${suit}s`;
};

const SHAPES = {
  heart:
    "M0 5C-1.6 2.8-5 1.2-5-1.7-5-4.4-1.5-5 0-2.6 1.5-5 5-4.4 5-1.7 5 1.2 1.6 2.8 0 5Z",
  diamond:
    "M0-5.2C1 -3 2.6-1.2 4 0 2.6 1.2 1 3 0 5.2-1 3-2.6 1.2-4 0-2.6-1.2-1-3 0-5.2Z",
  spade:
    "M0-5C1.6-2.8 5-1 5 1.5 5 4 2 4.3.6 2.6.7 3.9 1.2 4.7 2.1 5.1H-2.1C-1.2 4.7-.7 3.9-.6 2.6-2 4.3-5 4-5 1.5-5-1-1.6-2.8 0-5Z",
  club: "M0-5.1A2.4 2.4 0 0 1 1.9-1.2 2.45 2.45 0 1 1 .6 2.5C.7 3.8 1.2 4.7 2.1 5.1H-2.1C-1.2 4.7-.7 3.8-.6 2.5A2.45 2.45 0 1 1-1.9-1.2 2.4 2.4 0 0 1 0-5.1Z",
};

const L = -15;
const R = 15;
/** Where the pips go, as on any deck. */
const PIPS: Record<string, [number, number][]> = {
  A: [[0, 0]],
  2: [
    [0, -44],
    [0, 44],
  ],
  3: [
    [0, -44],
    [0, 0],
    [0, 44],
  ],
  4: [L, R].flatMap((x) => [-44, 44].map((y): [number, number] => [x, y])),
};
PIPS[5] = [...PIPS[4], [0, 0]];
PIPS[6] = [...PIPS[4], [L, 0], [R, 0]];
PIPS[7] = [...PIPS[6], [0, -22]];
PIPS[8] = [...PIPS[7], [0, 22]];
PIPS[9] = [L, R].flatMap((x) =>
  [-44, -14.7, 14.7, 44].map((y): [number, number] => [x, y]),
);
PIPS[10] = [...PIPS[9], [0, -29], [0, 29]];
PIPS[9] = [...PIPS[9], [0, 0]];

/** Half of a jack, queen or king, made of a few plain shapes. */
function Half({ rank, ink }: { rank: string; ink: string }) {
  return (
    <>
      <path d="M-28 0A28 28 0 0 1 28 0Z" fill={ink} />
      <path d="M-15 0A15 15 0 0 1 15 0Z" fill={paint.ochre} />
      <path d="M-6 0V-28H6V0Z" fill={paint.paper} />
      <circle cy="-31" r="9.5" fill={paint.cream} />
      {rank === "J" && (
        <path d="M-10.5 -34A10.5 10.5 0 0 1 10.5 -34Z" fill={ink} />
      )}
      {rank === "Q" && (
        <>
          <path d="M-10.5 -35C-8 -44 8 -44 10.5 -35Z" fill={paint.ochre} />
          <circle cy="-44" r="2.4" fill={ink} />
        </>
      )}
      {rank === "K" && (
        <path
          d="M-10.5 -34V-46L-5 -40.5 0 -47 5 -40.5 10.5 -46V-34Z"
          fill={paint.ochre}
        />
      )}
    </>
  );
}

/** The front of a card, 100 by 140. */
export function Face({ card }: { card: number }) {
  const { suit, rank } = cardOf(card);
  const red = suit === "heart" || suit === "diamond";
  const ink = red ? paint.clay : paint.night;
  const pip = (x: number, y: number, size: number, key?: number) => (
    <path
      key={key}
      d={SHAPES[suit]}
      transform={`translate(${x} ${y}) scale(${y > 0 ? -size : size})`}
    />
  );
  const corner = (
    <>
      <text
        x="-40"
        y="-53"
        textAnchor="middle"
        fontSize="15"
        fontWeight="525"
        letterSpacing={rank === "10" ? "-1.5" : undefined}
      >
        {rank}
      </text>
      {pip(-40, -43.5, 0.86)}
    </>
  );
  const court = "JQK".includes(rank);
  return (
    <svg viewBox="-50 -70 100 140" fill={ink}>
      {corner}
      <g transform="rotate(180)">{corner}</g>
      {court ? (
        <>
          <clipPath id="card-court">
            <rect x="-27" y="-54" width="54" height="108" rx="3" />
          </clipPath>
          <g clipPath="url(#card-court)">
            <rect
              x="-27"
              y="-54"
              width="54"
              height="108"
              fill={red ? paint.rose : paint.sky}
            />
            <Half rank={rank} ink={ink} />
            <g transform="rotate(180)">
              <Half rank={rank} ink={ink} />
            </g>
            <rect x="-27" y="-0.6" width="54" height="1.2" fill={paint.paper} />
          </g>
        </>
      ) : (
        PIPS[rank].map(([x, y], i) => pip(x, y, rank === "A" ? 3.6 : 1.7, i))
      )}
    </svg>
  );
}

/** The back: quarter circles, turned so they join up both ways round. */
export function Back() {
  return (
    <svg viewBox="-50 -70 100 140">
      <rect x="-44" y="-64" width="88" height="128" rx="4" fill={paint.night} />
      {Array.from({ length: 40 }, (_, i) => {
        const x = (i % 5) - 2;
        const y = Math.floor(i / 5) - 3.5;
        return (
          <path
            key={i}
            d="M-8 -8H8A16 16 0 0 1 -8 8Z"
            transform={`translate(${x * 16.4} ${y * 15.2}) scale(0.88) rotate(${(((i % 5) + Math.floor(i / 5)) % 4) * 90})`}
            fill={(i * 7) % 5 === 1 ? paint.clay : paint.sky}
          />
        );
      })}
    </svg>
  );
}
