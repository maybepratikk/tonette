"use client";

import dynamic from "next/dynamic";

// Next.js sends what the 404 page imports along with every other page too, so
// the strings only come when they're needed.
export const StringsHere = dynamic(() =>
  import("@/components/strings").then(({ Strings }) => Strings),
);
