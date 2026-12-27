"use client";

import Link from "next/link";
import { useEffect, useRef, type KeyboardEvent } from "react";
import { MuteButton } from "@/components/page/mute-button";
import type { BlocksWorld } from "@/components/not-found/blocks-world";
import { textLinkClass } from "@/components/page/outside-link";
import { In3d } from "@/components/playground/in-3d";
import { track } from "@/lib/site/track";
import { cn } from "@/lib/utils";

const NAMES = ["The first 4", "The 0", "The last 4"];

const load = async () =>
  (await import("@/components/not-found/blocks-world")).makeBlocks;

/** The whole 404 page: three big blocks to throw around, and the way home. */
export function Blocks() {
  const world = useRef<BlocksWorld>(null);
  useEffect(() => track("page_not_found"), []);
  const onKeyDown = (i: number) => (e: KeyboardEvent) => {
    const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!way) return;
    e.preventDefault();
    world.current?.shove(i, way);
  };
  return (
    <main className="relative h-dvh min-h-64 overflow-hidden">
      <In3d
        load={load}
        world={world}
        className="absolute inset-0 select-none"
        label="404, in three blocks. Enter throws one up, and the arrow keys push it."
      >
        {NAMES.map((name, i) => (
          <button
            key={name}
            type="button"
            data-sound="none"
            aria-label={name}
            onClick={() => world.current?.toss(i)}
            onKeyDown={onKeyDown(i)}
            className="pointer-events-none absolute top-0 left-0 rounded-full focus-visible:halo"
          />
        ))}
      </In3d>
      <div className="pointer-events-none absolute inset-x-4 bottom-[max(9%,env(safe-area-inset-bottom))] flex flex-col items-center gap-1 text-center">
        <h1 className="text-title">Page not found</h1>
        <p className="text-body">
          Throw the blocks around, or{" "}
          <Link
            href="/"
            className={cn(textLinkClass, "pointer-events-auto py-2")}
          >
            go home
          </Link>
          .
        </p>
      </div>
      <MuteButton className="absolute top-[max(1rem,env(safe-area-inset-top))] right-[max(1rem,env(safe-area-inset-right))] size-9 transition-colors duration-150 ease-out pointer-coarse:size-10" />
    </main>
  );
}
