"use client";

import { useEffect, useState } from "react";
import { buttonClass } from "@/components/button";
import { IconArrowRotateClockwise } from "@/components/icons";
import { Swap } from "@/components/swap";
import { up } from "@/lib/sound/sounds";
import { playAfter, trigger } from "@/lib/studio/store";
import { cn } from "@/lib/utils";
import { Meter, useLater } from "./shared";

const PARTS = 8;
const STEP = 220;

export function Upload() {
  const [part, setPart] = useState<number | null>(null);
  const { later } = useLater();
  const done = part === PARTS;

  const start = () => {
    if (part !== null && !done) return;
    setPart(0);
    trigger("progress");
    for (let i = 1; i <= PARTS; i++) {
      later(i * STEP, () => {
        setPart(i);
        // Climbs with the bar, so you can hear how far along it is.
        if (i < PARTS) playAfter("progress", up("progress", i));
        else playAfter("complete");
      });
    }
  };

  return (
    <div className="flex w-full max-w-72 flex-col gap-4">
      <div className="flex flex-col gap-2 text-sm text-foreground">
        <span className="flex justify-between">
          Drums.wav
          <span className="text-muted-foreground tabular-nums">
            {part === null
              ? "12 MB"
              : done
                ? "Uploaded"
                : `${Math.round((part / PARTS) * 100)}%`}
          </span>
        </span>
        <Meter label="Upload" value={(part ?? 0) / PARTS} step={STEP} />
      </div>
      <button
        type="button"
        onClick={start}
        className={buttonClass("quiet", "self-start")}
      >
        {done ? "Upload again" : "Upload"}
      </button>
    </div>
  );
}

export function Countdown() {
  const [left, setLeft] = useState<number | null>(null);
  const { later, clear } = useLater();
  const running = left !== null && left > 0;

  const start = () => {
    clear();
    setLeft(3);
    trigger("count");
    for (const next of [2, 1]) {
      later((3 - next) * 1000, () => {
        setLeft(next);
        playAfter("count");
      });
    }
    later(3000, () => {
      setLeft(0);
      playAfter("alarm");
    });
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <p
        role="timer"
        className="text-[32px]/none font-[450] text-foreground tabular-nums"
      >
        0:0{left ?? 3}
      </p>
      <button
        type="button"
        data-usual={running ? "tap" : "count"}
        onClick={() => {
          if (!running) return start();
          clear();
          setLeft(null);
          trigger("tap");
        }}
        className={buttonClass("quiet")}
      >
        <Swap swapped={running} to="Cancel">
          Start
        </Swap>
      </button>
    </div>
  );
}

export function Refresh() {
  const [turns, setTurns] = useState(0);
  const [busy, setBusy] = useState(false);
  const { later } = useLater();
  return (
    <div className="flex items-center gap-3 rounded-full bg-control p-1 pl-4 text-[13px] text-muted-foreground inner-ring">
      <span aria-live="polite" className="min-w-34 whitespace-nowrap">
        {busy
          ? "Updating…"
          : turns
            ? "Updated just now"
            : "Updated an hour ago"}
      </span>
      <button
        type="button"
        aria-label="Refresh"
        onClick={() => {
          if (busy) return;
          setBusy(true);
          setTurns(turns + 1);
          trigger("refresh");
          later(700, () => setBusy(false));
        }}
        className={buttonClass("icon")}
      >
        <IconArrowRotateClockwise
          size={18}
          className="transition-[rotate] duration-700 ease-out motion-reduce:transition-none"
          style={{ rotate: `${turns * 360}deg` }}
        />
      </button>
    </div>
  );
}

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export function Recording() {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!recording) return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [recording]);

  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        aria-pressed={recording}
        aria-label="Record"
        onClick={() => {
          if (!recording) setSeconds(0);
          setRecording(!recording);
          trigger(recording ? "stop" : "record");
        }}
        className="flex size-12 items-center justify-center rounded-full bg-control inner-ring transition-[background-color,scale] duration-150 ease-out hover:bg-control-hover active:scale-[0.97]"
      >
        <span
          className={cn(
            "size-5 bg-primary transition-[border-radius,scale] duration-200 ease-out",
            recording ? "scale-80 rounded-sm" : "rounded-[10px]",
          )}
        />
      </button>
      <span className="w-24 text-sm text-foreground tabular-nums">
        {clock(seconds)}
        <span className="block text-[13px] text-muted-foreground">
          {recording ? "Recording" : seconds ? "Saved" : "Ready"}
        </span>
      </span>
    </div>
  );
}
