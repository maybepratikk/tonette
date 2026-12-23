"use client";

import dynamic from "next/dynamic";

// Next.js sends what the 404 page imports along with every other page too, so
// the blocks only come when they're needed.
export const BlocksHere = dynamic(() =>
  import("@/components/not-found/blocks").then(({ Blocks }) => Blocks),
);
