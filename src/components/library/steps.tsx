"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { buttonClass } from "@/components/button";
import { CopyButton } from "@/components/copy-button";
import { IconArrowInbox } from "@/components/icons";
import { Agents } from "@/components/library/agents";
import { CommandButton } from "@/components/library/command";
import { DownloadLink } from "@/components/library/get";
import { pillClass, SoundPills } from "@/components/library/sound-pills";
import { Wave } from "@/components/library/wave";
import { choosePreset, useChosenPreset } from "@/lib/library/chosen-preset";
import { ALL, fileOf, packSize, sets, type SetId } from "@/lib/library/library";
import { prepareSome } from "@/lib/library/library-player";
import { PATIENT, playAlone } from "@/lib/sound/play-files";
import { track } from "@/lib/site/track";
import { cn } from "@/lib/utils";
import { whenNear } from "@/lib/when-near";

/** Something to ask an agent, and what the MCP link answers. */
export interface Asked {
  id: string;
  /** The kind of app, in a word. */
  name: string;
  text: string;
  presets: SetId[];
}

const HEARD = ["click", "success", "notify"];

/** A card like those with the examples, for one thing to do. */
function Step({
  title,
  about,
  className,
  children,
  footer,
}: {
  title: string;
  about: string;
  className?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const id = useId();
  return (
    <article
      aria-labelledby={id}
      className={cn("flex min-w-0 flex-col rounded-card bg-card", className)}
    >
      <header className="px-5.5 pt-5">
        <h3 id={id} className="text-title">
          {title}
        </h3>
        <p className="text-[13px]/[1.5] text-balance text-muted-foreground">
          {about}
        </p>
      </header>
      {children}
      {footer && (
        <footer className="flex items-center justify-between gap-2 px-3 pb-3 pointer-coarse:px-2 pointer-coarse:pb-2">
          {footer}
        </footer>
      )}
    </article>
  );
}

/**
 * How the sounds get in someone's app: connect, ask, and pick. The last two
 * can be tried here, with what the MCP link really answers. Or without one.
 */
export function Steps({ siteUrl, asked }: { siteUrl: string; asked: Asked[] }) {
  const chosen = useChosenPreset();
  const [now, setNow] = useState(asked[0]);
  const [heard, setHeard] = useState({
    preset: "",
    sound: "success",
    plays: 0,
  });
  const list = useRef<HTMLUListElement>(null);
  useEffect(
    () =>
      whenNear(list.current!, () => {
        for (const id of now.presets) prepareSome(id, HEARD);
      }),
    [now],
  );
  const play = (preset: SetId, sound: string) => {
    setHeard({ preset, sound, plays: heard.plays + 1 });
    playAlone(fileOf(preset, sound), PATIENT);
  };

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <Step title="Connect your agent" about="One press, or one line to paste">
        <div className="flex flex-1 flex-col justify-end px-2 pt-4 pb-2">
          <Agents siteUrl={siteUrl} />
        </div>
      </Step>

      <Step
        title="Say how it should sound"
        about="In your own words"
        footer={
          <>
            <div role="group" aria-label="Kind of app" className="flex min-w-0">
              {asked.map((one) => (
                <button
                  key={one.id}
                  type="button"
                  aria-pressed={one === now}
                  onClick={() => {
                    setNow(one);
                    setHeard({ ...heard, preset: "", plays: 0 });
                  }}
                  className={pillClass(one === now)}
                >
                  {one.name}
                </button>
              ))}
            </div>
            <CopyButton
              label="Copy"
              text={() => now.text}
              onCopied={() => track("library_ask", { app: now.id })}
            />
          </>
        }
      >
        <div className="flex min-h-40 flex-1 items-center px-5.5 py-6 sm:min-h-64">
          <p
            aria-live="polite"
            className="ml-auto max-w-56 rounded-[20px] rounded-br-md bg-control px-4 py-3 text-sm/[1.5] inner-ring"
          >
            {now.text}
          </p>
        </div>
      </Step>

      <Step
        title="Listen and pick one"
        about="Your agent adds it, side panel and all"
        className="sm:max-lg:col-span-2"
        footer={
          <SoundPills
            sounds={HEARD}
            heard={heard.sound}
            onPlay={(sound) => {
              const preset =
                now.presets.find((id) => id === (heard.preset || chosen)) ??
                now.presets[0];
              play(preset, sound);
              track("library_play", { set: preset, sound, way: "pill" });
            }}
          />
        }
      >
        <ul
          ref={list}
          data-sound="none"
          className="flex flex-1 flex-col justify-center gap-1 px-2 py-3"
        >
          {now.presets.map((id) => {
            const { name, feels, sounds } = sets.find((set) => set.id === id)!;
            return (
              <li key={id}>
                <button
                  type="button"
                  aria-label={`Hear ${name}, and pick it`}
                  aria-pressed={id === chosen}
                  onClick={() => {
                    choosePreset(id);
                    play(id, heard.sound);
                    track("library_set", { set: id });
                  }}
                  className={cn(
                    "flex h-14 w-full items-center justify-between gap-4 rounded-[20px] px-3.5 text-left transition-[background-color,scale] duration-150 ease-out active:scale-[0.98]",
                    id === chosen ? "bg-fill" : "hover:bg-control",
                  )}
                >
                  <span className="min-w-0">
                    <span className="block text-sm/[1.4]">{name}</span>
                    <span className="block truncate text-[13px]/[1.4] text-muted-foreground first-letter:uppercase">
                      {feels.slice(0, 3).join(", ")}
                    </span>
                  </span>
                  <Wave
                    {...sounds[heard.sound]}
                    plays={heard.preset === id ? heard.plays : 0}
                    className="w-16"
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </Step>

      <section
        aria-labelledby="yourself-title"
        className="col-span-full flex rounded-card bg-card max-lg:flex-col lg:items-center lg:justify-between lg:gap-6 lg:pr-5.5"
      >
        <div className="px-5.5 py-5 lg:pr-0">
          <h3 id="yourself-title" className="text-title">
            Or add them yourself
          </h3>
          <p className="text-[13px]/[1.5] text-balance text-muted-foreground">
            One command in a web app, side panel and all. MP3s for anything
            else.
          </p>
        </div>
        <div className="flex gap-2 max-lg:px-5.5 max-lg:pb-5.5 max-sm:flex-col max-sm:px-2 max-sm:pb-2">
          <CommandButton of={chosen} className="h-10 pl-3 text-sm" />
          {[chosen, ALL].map((id) => (
            <DownloadLink
              key={id === ALL ? id : "one"}
              of={id}
              className={buttonClass("quiet", "h-10 pl-3 text-sm tabular-nums")}
            >
              <IconArrowInbox size={18} />
              {id === ALL
                ? `All ${sets.length}, `
                : `${sets.find((set) => set.id === id)!.name}, `}
              {packSize(id)}
            </DownloadLink>
          ))}
        </div>
      </section>
    </div>
  );
}
