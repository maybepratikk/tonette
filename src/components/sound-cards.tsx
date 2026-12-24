"use client";

import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import { IconArrowInbox } from "@/components/icons";
import { PageSounds } from "@/components/page-sounds";
import { TextSection } from "@/components/text";
import { downloadWav } from "@/lib/download";
import { length } from "@/lib/engine";
import { feels, feelSet, type Feel } from "@/lib/feels";
import type { LibrarySound } from "@/lib/library";
import { peaks, render } from "@/lib/render";
import { soundIds, type SoundId } from "@/lib/sounds";
import { playOther } from "@/lib/store";
import { track } from "@/lib/track";
import { cn } from "@/lib/utils";

const BARS = 21;
const TALL = 28;
// Quieter than this at the end is left out of a drawing, so that a long fade
// doesn't squeeze what matters.
const FAINT = 0.04;
// How long the light takes to go once the sound has, in milliseconds.
const FADE = 300;

type Shape = number[];
type Shapes = Partial<Record<SoundId, Shape>>;

const drawn = new Map<Feel, Shapes>();
const flat: Shape = Array(BARS).fill(0);

/** A sound's shape from 0 to 1, up to where it has faded. */
async function shapeOf(id: SoundId, feel: Feel) {
  const buffer = await render(feelSet(feel)[id]);
  const fine = peaks(buffer, BARS * 16);
  const loudest = Math.max(...fine);
  const end = fine.findLastIndex((level) => level > loudest * FAINT) + 1;
  return Array.from({ length: BARS }, (_, i) => {
    const from = Math.floor((i * end) / BARS);
    const to = Math.max(Math.ceil(((i + 1) * end) / BARS), from + 1);
    // The root lifts the quiet tail, closer to how loud it sounds.
    return (Math.max(...fine.slice(from, to)) / loudest) ** 0.6;
  });
}

/** All the shapes for a feel. The last ones stay until the next are ready. */
function useShapes(feel: Feel) {
  const [shapes, setShapes] = useState<Shapes>({});
  useEffect(() => {
    let current = true;
    (async () => {
      let all = drawn.get(feel);
      if (!all) {
        all = {};
        for (const id of soundIds) {
          all[id] = await shapeOf(id, feel);
          if (!current) return;
        }
        drawn.set(feel, all);
      }
      if (current) setShapes(all);
    })();
    return () => {
      current = false;
    };
  }, [feel]);
  return shapes;
}

function Bars({ shape }: { shape: Shape }) {
  return (
    <svg
      viewBox={`0 0 ${BARS * 6 - 4} ${TALL}`}
      className="block w-full"
      fill="currentColor"
    >
      {shape.map((level, i) => {
        const height = Math.max(level * TALL, 2);
        return (
          <rect
            key={i}
            x={i * 6}
            width={2}
            rx={1}
            className="transition-[y,height] duration-200 ease-out"
            style={{
              y: `${(TALL - height) / 2}px`,
              height: `${height}px`,
            }}
          />
        );
      })}
    </svg>
  );
}

/** Soft, medium or hard, for every sound at once. */
function FeelSlider({
  value,
  onChange,
}: {
  value: Feel;
  onChange: (feel: Feel) => void;
}) {
  const at = feels.findIndex(({ id }) => id === value);
  const last = feels.length - 1;
  // The knob's middle: 20px in from either end.
  const position = `calc(20px + (100% - 40px) * ${at / last})`;
  return (
    <div className="relative flex flex-col gap-2.5">
      <div
        aria-hidden
        className="relative h-10 overflow-hidden rounded-full bg-control inner-ring"
      >
        <span
          className="absolute inset-y-0 left-0 rounded-full bg-fill transition-[width] duration-200 ease-out"
          style={{ width: `calc(${position} + 20px)` }}
        />
        {feels.map(({ id }, i) => (
          <span
            key={id}
            className="absolute top-[18px] size-1 -translate-x-1/2 rounded-full bg-knob"
            style={{ left: `calc(20px + (100% - 40px) * ${i / last})` }}
          />
        ))}
        <span
          className="absolute top-1 size-8 -translate-x-1/2 rounded-full bg-primary transition-[left] duration-200 ease-out"
          style={{ left: position }}
        />
      </div>
      <div aria-hidden className="flex justify-between text-[13px]/[1.5]">
        {feels.map(({ id, name }, i) => (
          <span
            key={id}
            className={cn(
              "w-20 transition-colors duration-150 ease-out",
              i > 0 && (i < last ? "text-center" : "text-right"),
              id === value ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {name}
          </span>
        ))}
      </div>
      {/* Over the words too, so that pressing one of them picks it. */}
      <input
        type="range"
        // What's chosen is heard instead.
        data-sound="none"
        aria-label="How hard the sounds hit"
        aria-valuetext={feels[at].name}
        min={0}
        max={last}
        step={1}
        value={at}
        onChange={(e) => onChange(feels[Number(e.target.value)].id)}
        className="peer absolute inset-0 size-full cursor-pointer opacity-0"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-10 rounded-full peer-focus-visible:halo"
      />
    </div>
  );
}

function Card({
  sound: { id, name, about },
  feel,
  shape,
  chosen,
  onPlay,
}: {
  sound: LibrarySound;
  feel: Feel;
  shape: Shape;
  /** The last one played. It keeps its download in view, as on a phone there's
      no pointing at a card. */
  chosen: boolean;
  onPlay: () => void;
}) {
  const lit = useRef<HTMLSpanElement>(null);
  const sweep = useRef<Animation>(undefined);
  const sound = feelSet(feel)[id];

  // Lights up from left to right in step with the sound, then fades.
  const light = () => {
    const playing = length(sound) * 1000;
    const whole = playing + FADE;
    sweep.current?.cancel();
    sweep.current = lit.current?.animate(
      [
        { clipPath: "inset(0 100% 0 0)", opacity: 1 },
        { clipPath: "inset(0 0% 0 0)", opacity: 1, offset: playing / whole },
        { clipPath: "inset(0 0% 0 0)", opacity: 0 },
      ],
      { duration: whole },
    );
  };

  return (
    <li className="group relative">
      <button
        type="button"
        aria-label={`Play ${name}`}
        aria-describedby={`${id}-about`}
        onClick={() => {
          playOther(sound);
          light();
          onPlay();
          track("sound_play", { sound: id, feel });
        }}
        className={cn(
          "flex h-24 w-full flex-col justify-between rounded-[20px] p-4 text-left transition-[background-color,scale] duration-150 ease-out group-hover:bg-control-hover active:scale-[0.98]",
          chosen ? "bg-control-hover" : "bg-card",
        )}
      >
        <span className="text-[13px]/[1.5]">{name}</span>
        <span aria-hidden className="relative block w-full text-label">
          <Bars shape={shape} />
          <span
            ref={lit}
            className="absolute inset-0 text-foreground opacity-0"
          >
            <Bars shape={shape} />
          </span>
        </span>
      </button>
      <span id={`${id}-about`} className="sr-only">
        {about}
      </span>
      <button
        type="button"
        aria-label={`Download ${name} as a WAV file`}
        title="Download as a WAV file"
        onClick={() => {
          downloadWav(`${id}-${feel}`, sound);
          track("sound_download", { sound: name });
        }}
        className={buttonClass(
          "icon",
          cn(
            "absolute top-2.5 right-2 transition-[background-color,color,scale,opacity] focus-visible:opacity-100",
            chosen
              ? "text-foreground"
              : "pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100",
          ),
        )}
      >
        <IconArrowInbox size={18} />
      </button>
    </li>
  );
}

/** Every sound as a card to play and save, and how hard they all hit. */
export function SoundCards({
  groups,
}: {
  groups: { id: string; title: string; sounds: LibrarySound[] }[];
}) {
  const [feel, setFeel] = useState<Feel>("medium");
  const [chosen, setChosen] = useState<SoundId>();
  const shapes = useShapes(feel);
  return (
    <>
      <PageSounds sounds={feelSet(feel)} />
      <div className="-mt-7">
        <FeelSlider
          value={feel}
          onChange={(next) => {
            setFeel(next);
            // The one they were listening to, so the change is easy to hear.
            playOther(feelSet(next)[chosen ?? "tap"]);
            track("sound_feel", { feel: next });
          }}
        />
      </div>
      {groups.map(({ id, title, sounds }) => (
        <TextSection key={id} id={id} title={title}>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {sounds.map((sound) => (
              <Card
                key={sound.id}
                sound={sound}
                feel={feel}
                shape={shapes[sound.id] ?? flat}
                chosen={sound.id === chosen}
                onPlay={() => setChosen(sound.id)}
              />
            ))}
          </ul>
        </TextSection>
      ))}
    </>
  );
}
