"use client";

import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import {
  IconCheckmark2Medium,
  IconHeart,
  IconMinusMedium,
  IconPlusMedium,
  IconStar,
  IconTrashCan,
} from "@/components/icons";
import { Segmented } from "@/components/segmented";
import { SliderRow } from "@/components/panel/slider-row";
import { Swap } from "@/components/swap";
import { SwitchTrack } from "@/components/switch";
import type { Slider } from "@/lib/sound/controls";
import { down, up } from "@/lib/sound/sounds";
import { trigger } from "@/lib/studio/store";
import { cn } from "@/lib/utils";
import { useLater } from "./shared";

export function Buttons() {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!saved) return;
    const back = setTimeout(() => setSaved(false), 1500);
    return () => clearTimeout(back);
  }, [saved]);

  return (
    <div className="flex gap-2">
      <button
        type="button"
        onClick={() => {
          setSaved(true);
          trigger("tap");
        }}
        className={buttonClass("primary")}
      >
        <Swap
          swapped={saved}
          to={
            <>
              <IconCheckmark2Medium size={18} />
              Saved
            </>
          }
        >
          Save changes
        </Swap>
      </button>
      <button
        type="button"
        onClick={() => trigger("tap")}
        className={buttonClass("quiet")}
      >
        Cancel
      </button>
    </div>
  );
}

export function Switches() {
  const [on, setOn] = useState({ "Weekly summary": true, Mentions: false });
  return (
    <div className="flex w-full max-w-60 flex-col gap-1">
      {Object.entries(on).map(([label, value]) => (
        <button
          key={label}
          type="button"
          role="switch"
          aria-checked={value}
          onClick={() => {
            setOn({ ...on, [label]: !value });
            trigger("toggle", value ? down("toggle") : undefined);
          }}
          className="group/switch flex items-center justify-between py-2 text-sm text-foreground"
        >
          {label}
          <SwitchTrack on={value} />
        </button>
      ))}
    </div>
  );
}

const PERIODS = ["Day", "Week", "Month", "Year"].map((period) => ({
  value: period,
  label: period,
}));

export function Tabs() {
  const [current, setCurrent] = useState("Week");
  return (
    <Segmented
      label="Period"
      options={PERIODS}
      value={current}
      onChange={setCurrent}
      onPress={() => trigger("select")}
      className="w-full max-w-60"
    />
  );
}

const SIZE: Slider = {
  label: "Size",
  min: 0,
  max: 12,
  step: 1,
  unit: { format: String, parse: parseFloat },
};

export function Sliders() {
  const [value, setValue] = useState(5);
  const pressed = useRef(value);
  const tick = (next: number) => trigger("tick", up("tick", next - 8));
  return (
    <div
      // A press that changes nothing should still answer.
      onPointerDownCapture={() => (pressed.current = value)}
      onClick={() => pressed.current === value && tick(value)}
      className="w-full max-w-60"
    >
      <SliderRow
        control={SIZE}
        value={value}
        original={5}
        onChange={(next) => {
          setValue(next);
          tick(next);
        }}
      />
    </div>
  );
}

const MOST = 9;

export function Quantity() {
  const [count, setCount] = useState(1);
  const change = (next: number) => {
    // Not `disabled`, which would drop the focus at either end.
    if (next < 0 || next > MOST) return;
    setCount(next);
    trigger("step", up("step", next - 3));
  };
  return (
    <div
      role="group"
      aria-label="Quantity"
      className="flex items-center rounded-full bg-control p-1 inner-ring"
    >
      <button
        type="button"
        aria-label="One less"
        aria-disabled={count === 0}
        onClick={() => change(count - 1)}
        className={buttonClass("icon", "aria-disabled:text-label")}
      >
        <IconMinusMedium size={18} />
      </button>
      <output className="w-10 text-center text-sm text-foreground tabular-nums">
        {count}
      </output>
      <button
        type="button"
        aria-label="One more"
        aria-disabled={count === MOST}
        onClick={() => change(count + 1)}
        className={buttonClass("icon", "aria-disabled:text-label")}
      >
        <IconPlusMedium size={18} />
      </button>
    </div>
  );
}

export function Likes() {
  const [liked, setLiked] = useState(false);
  return (
    <button
      type="button"
      aria-pressed={liked}
      aria-label="Like"
      onClick={() => {
        setLiked(!liked);
        trigger("like", liked ? down("like") : undefined);
      }}
      className={buttonClass("quiet")}
    >
      <IconHeart
        // Drawn as plain shapes, which can be filled.
        mode="raw"
        size={18}
        className={cn(
          "transition-[fill,scale] duration-200 ease-out",
          liked ? "scale-110 fill-current" : "fill-transparent",
        )}
      />
      <span className="tabular-nums">{liked ? 129 : 128}</span>
    </button>
  );
}

const STARS = 5;

export function Ratings() {
  const [rating, setRating] = useState(3);
  return (
    <div role="radiogroup" aria-label="Rating" className="flex">
      {Array.from({ length: STARS }, (_, i) => (
        <label
          key={i}
          className="rounded-full p-1.5 transition-[scale] duration-150 ease-out active:scale-90 has-focus-visible:halo"
        >
          <input
            type="radio"
            name="rating"
            aria-label={`${i + 1} of 5`}
            checked={rating === i + 1}
            onChange={() => setRating(i + 1)}
            onClick={() => trigger("rate", up("rate", i))}
            className="sr-only"
          />
          <IconStar
            mode="raw"
            size={22}
            className={cn(
              "transition-[fill,color] duration-150 ease-out",
              i < rating
                ? "fill-current text-foreground"
                : "fill-transparent text-label",
            )}
          />
        </label>
      ))}
    </div>
  );
}

const HOLD = 900;

export function Hold() {
  const [state, setState] = useState<"idle" | "holding" | "done">("idle");
  const { later, clear } = useLater();

  const start = () => {
    if (state !== "idle") return;
    setState("holding");
    later(HOLD, () => {
      setState("done");
      trigger("delete");
      later(1600, () => setState("idle"));
    });
  };
  const cancel = () => {
    if (state !== "holding") return;
    clear();
    setState("idle");
  };

  return (
    <button
      type="button"
      // Only holding it to the end does something.
      data-sound="none"
      onPointerDown={(e) => e.button === 0 && start()}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !e.repeat) start();
      }}
      onKeyUp={cancel}
      onBlur={cancel}
      onContextMenu={(e) => e.preventDefault()}
      className={buttonClass("quiet", "relative overflow-hidden")}
    >
      <span
        aria-hidden
        data-progress
        className="absolute inset-0 bg-fill transition-[clip-path]"
        style={{
          clipPath: `inset(0 ${state === "holding" ? 0 : 100}% 0 0)`,
          // Slow while you decide, quick to let go.
          transitionDuration: state === "holding" ? `${HOLD}ms` : "200ms",
          transitionTimingFunction:
            state === "holding" ? "linear" : "var(--ease-out)",
        }}
      />
      <span className="relative">
        <Swap swapped={state === "done"} to="Deleted">
          <IconTrashCan size={18} />
          Hold to delete
        </Swap>
      </span>
    </button>
  );
}

export function Camera() {
  const [photos, setPhotos] = useState(0);
  const flash = useRef<HTMLSpanElement>(null);
  return (
    <div className="flex items-center gap-5">
      <div className="relative flex h-24 w-36 items-end overflow-hidden rounded-[20px] bg-control p-3 text-xs text-muted-foreground tabular-nums inner-ring">
        {photos === 1 ? "1 photo" : `${photos} photos`}
        <span
          ref={flash}
          aria-hidden
          className="absolute inset-0 bg-primary opacity-0"
        />
      </div>
      <button
        type="button"
        aria-label="Take a photo"
        onClick={() => {
          setPhotos(photos + 1);
          trigger("shutter");
          flash.current?.animate([{ opacity: 0.35 }, { opacity: 0 }], {
            duration: 220,
            easing: "ease-out",
          });
        }}
        className="group/shutter flex size-12 items-center justify-center rounded-full border-2 border-primary"
      >
        <span className="size-9 rounded-full bg-primary transition-[scale] duration-150 ease-out group-active/shutter:scale-90" />
      </button>
    </div>
  );
}
