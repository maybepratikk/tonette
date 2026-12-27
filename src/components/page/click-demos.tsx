"use client";

import { useRef } from "react";
import { buttonClass } from "@/components/button";
import { render, toWav } from "@/lib/sound/render";
import { originals } from "@/lib/sound/sounds";
import { isMuted } from "../../../runtime/sounds";

/** The guide's own code, to press. These two make their sound themselves. */
export function FileDemo() {
  const click = useRef<HTMLAudioElement>(null);
  return (
    <button
      type="button"
      data-sound="none"
      onClick={async () => {
        if (isMuted()) return;
        // Tap, as the panel on the home page saves it.
        click.current ??= new Audio(
          URL.createObjectURL(toWav(await render(originals.tap))),
        );
        click.current.currentTime = 0;
        click.current.play().catch(() => {});
      }}
      className={buttonClass("quiet", "self-start")}
    >
      Hear the file
    </button>
  );
}

let audio: AudioContext | undefined;

/** Exactly what the guide shows. */
function playClick() {
  audio ??= new AudioContext();
  void audio.resume();
  const now = audio.currentTime;
  const tone = audio.createOscillator();
  const level = audio.createGain();
  tone.frequency.setValueAtTime(660, now);
  tone.frequency.exponentialRampToValueAtTime(430, now + 0.02);
  level.gain.setValueAtTime(0.2, now);
  level.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
  tone.connect(level).connect(audio.destination);
  tone.start(now);
  tone.stop(now + 0.08);
}

export function CodeDemo() {
  return (
    <button
      type="button"
      data-sound="none"
      onClick={() => {
        if (!isMuted()) playClick();
      }}
      className={buttonClass("quiet", "self-start")}
    >
      Hear the code
    </button>
  );
}

/** Nothing on them: the page's own Sounds plays these, as in anyone's app. */
export function LibraryDemo() {
  return (
    <div className="flex gap-1.5">
      <button type="button" className={buttonClass("quiet")}>
        Save
      </button>
      <button
        type="button"
        data-sound="delete"
        className={buttonClass("quiet")}
      >
        Delete
      </button>
    </div>
  );
}
