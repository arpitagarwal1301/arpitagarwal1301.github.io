/** Nine resting places, one swipe apart, and the way between them. */
export const LAST_STOP = 8;

/** The stop each menu entry opens: hero, the four products, more work, contact. */
export const DOORS = [0, 2, 3, 4, 6, 7, 8];

/* From each stop to the next: seconds if left alone, then [share of the way, point in the story] */
export const LEG: [number, [number, number][]][] = [
  [
    1.5,
    [
      [0, 0],
      [0.04, 0.18],
      [0.92, 0.86],
      [1, 1.12],
    ],
  ],
  [
    1.1,
    [
      [0, 1.12],
      [0.05, 1.2],
      [0.9, 1.4],
      [1, 1.56],
    ],
  ],
  [
    2,
    [
      [0, 1.56],
      [0.02, 1.8],
      [0.12, 1.9],
      [0.34, 2],
      [0.46, 2.16],
      [0.95, 2.5],
      [1, 2.68],
    ],
  ],
  [
    1.1,
    [
      [0, 2.68],
      [0.02, 2.9],
      [0.35, 3],
      [0.95, 3.14],
      [1, 3.5],
    ],
  ],
  [
    1.1,
    [
      [0, 3.5],
      [0.02, 3.9],
      [0.35, 4],
      [0.95, 4.15],
      [1, 4.17],
    ],
  ],
  [
    1.8,
    [
      [0, 4.17],
      [0.04, 4.23],
      [0.96, 4.61],
      [1, 4.76],
    ],
  ],
  [
    1.1,
    [
      [0, 4.76],
      [0.02, 4.9],
      [0.35, 5],
      [0.95, 5.13],
      [1, 5.35],
    ],
  ],
  [
    1.4,
    [
      [0, 5.35],
      [0.02, 5.75],
      [0.7, 5.99],
      [0.98, 6],
      [1, 6.5],
    ],
  ],
];
/** Where in the story a position between stops is. Whole numbers start a section: 1 is Wardlume, 2 is Slop Sensei. */
export const point = (x: number) => {
  const k = Math.min(LAST_STOP - 1, Math.floor(x)),
    u = x - k,
    P = LEG[k][1];
  let n = 1;
  while (u > P[n][0]) n++;
  const a = P[n - 1],
    b = P[n];
  return a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]);
};
