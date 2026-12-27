"use client";

import { useRef } from "react";
import { buttonClass } from "@/components/button";
import { CopyButton } from "@/components/copy-button";
import { useMoves } from "@/components/home/moves";
import { designSound, easings, startingDesign } from "@/lib/matching/design";
import { animate, motion, motionCss } from "@/lib/sound/motion";
import { setFrom } from "@/lib/sound/set";
import { soundNames } from "@/lib/sound/about";
import type { SoundId } from "@/lib/sound/sounds";
import {
  current,
  playOther,
  preview,
  select,
  useStudio,
} from "@/lib/studio/store";
import { track } from "@/lib/site/track";
import { cn } from "@/lib/utils";

// Sounds that move in ways you can tell apart.
const SHOWN: SoundId[] = [
  "tap",
  "like",
  "success",
  "error",
  "notify",
  "achievement",
];

const easing = (name: string) =>
  easings.find((option) => option.name === name)!.easing;

const ways = [
  { name: "Snappy", buttons: 4, duration: 100, easing: easing("Out") },
  { name: "Soft", buttons: 32, duration: 420, easing: easing("In out") },
  { name: "Bouncy", buttons: 22, duration: 260, easing: easing("Spring") },
].map(({ name, ...design }) => ({
  name,
  radius: design.buttons,
  sounds: setFrom(designSound({ ...startingDesign, light: 0.4, ...design })),
}));

/** The movement each sound brings with it. */
export function SoundMotion() {
  const studio = useStudio();
  const { active } = studio;
  // One picked on its own can differ from the sound it's one of.
  const { sound, name } = current(studio);
  const stage = useRef<HTMLButtonElement>(null);
  useMoves(stage);

  return (
    <section
      id="motion"
      aria-labelledby="motion-title"
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-1">
        <h2 id="motion-title" className="text-title">
          Sound and motion
        </h2>
        <p className="text-body text-pretty">
          Every sound comes with a movement made from the same settings. A
          longer fade settles more slowly, a rising note lifts, and each extra
          note is another beat. Edit the sound and the movement follows.
        </p>
      </div>

      <div className="flex flex-col items-center rounded-3xl bg-card">
        <div className="flex h-44 items-center">
          <button
            ref={stage}
            type="button"
            onClick={preview}
            className="flex h-14 min-w-40 items-center justify-center rounded-full bg-primary px-8 text-sm text-primary-foreground"
          >
            {name}
          </button>
        </div>
        <div className="flex flex-wrap justify-center gap-1.5 px-6 pb-5">
          {SHOWN.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === active}
              onClick={() => {
                select(id);
                preview();
              }}
              className={buttonClass(
                "quiet",
                cn("px-3 text-xs", id === active && "bg-fill hover:bg-fill"),
              )}
            >
              {soundNames[id]}
            </button>
          ))}
        </div>
        <div className="flex w-full items-center justify-between gap-4 border-t py-3 pr-3 pl-5">
          <p className="text-xs/[1.5] text-muted-foreground tabular-nums">
            Moves for {motion(sound).duration} ms
          </p>
          <CopyButton
            label="Copy as CSS"
            text={() => motionCss(active, sound)}
            onCopied={() => track("code_copy", { what: "css" })}
          />
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-3">
        <div>
          <h3 className="text-sm/[1.5]">One sound, three ways</h3>
          <p className="text-body text-pretty">
            {soundNames[active]} in three characters. Your own set isn’t
            changed.
          </p>
        </div>
        <div className="grid grid-cols-3 rounded-3xl bg-card py-10">
          {ways.map(({ name, radius, sounds }) => (
            <div key={name} className="flex justify-center">
              <button
                type="button"
                onClick={(e) => {
                  playOther(sounds[active]);
                  animate(e.currentTarget, sounds[active]);
                }}
                style={{ borderRadius: radius }}
                className="h-11 w-22 bg-fill text-[13px] inner-ring transition-colors duration-150 ease-out hover:bg-control-hover sm:w-24"
              >
                {name}
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
