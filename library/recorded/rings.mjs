/** A note that rings on for `long` milliseconds, most of them dying away. */
export const rings = (long) => ({ long, end: long * 0.7 });
