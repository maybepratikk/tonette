"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import {
  IconChevronDownMedium,
  IconCrossMedium,
  IconMagnifyingGlass,
} from "@/components/icons";
import { cards, cardsFor, mixed } from "@/components/library/cards";
import { CommandButton } from "@/components/library/command";
import { Fits } from "@/components/library/fits";
import { DownloadLink, GET_PRESET } from "@/components/library/get";
import { PresetCard } from "@/components/library/preset-card";
import { FIRST_HEARD, RandomButton } from "@/components/library/random";
import { Shelf } from "@/components/library/shelf";
import { SoundCard } from "@/components/library/sound-card";
import { pillClass } from "@/components/library/sound-pills";
import { thingCards } from "@/components/library/thing-cards";
import { MuteButton } from "@/components/mute-button";
import { textLinkClass } from "@/components/outside-link";
import { SoundMenu } from "@/components/sound-menu";
import { h2Class, topBarClass } from "@/components/wide-page";
import { choosePreset, useChosenPreset } from "@/lib/chosen-preset";
import {
  byKind,
  fileOf,
  moments,
  sets,
  things,
  THINGS,
  thingSounds,
} from "@/lib/library";
import { playFile, prepareChoosing, prepareSome } from "@/lib/library-player";
import { playAlone } from "@/lib/play-files";
import { track } from "@/lib/track";
import { useInTurn } from "@/lib/use-in-turn";
import { useWake } from "@/lib/use-wake";
import { cn } from "@/lib/utils";

const GROUPS = byKind.map(({ name, sets }) => ({
  title: name,
  items: sets.map(({ id }) => id),
}));
const nameOf = (id: string) => sets.find((set) => set.id === id)!.name;
/** What the demos play from another card's sounds. */
const SHARED = ["click", "close", "undo", "select"];

/** What to try, one of each: what happens, what it's like, and an app. */
const EXAMPLES = [
  "Wrong password",
  "Like a piano",
  "A sleep app",
  "Payment went through",
];
/** What nearly everyone has a use for, when nothing was found. */
const USUAL = ["Button click", "Saved", "File deleted", "New message"];
/** Three rows of what fits best. After that it's a guess. */
const MOST = 9;

type Engine = typeof import("@/lib/library-search");
const loadEngine = () => import("@/lib/library-search");

/** The search, the presets, and everything they have a sound for. */
export function Library({
  kinds,
}: {
  /** The page where a sound can be heard from every preset, by its name. */
  kinds: Record<string, string>;
}) {
  const chosen = useChosenPreset();
  const [text, setText] = useState("");
  /** Someone's still writing, so the last word may be half of one. */
  const [isTyping, setTyping] = useState(false);
  /** Goes up each time the best one is played for someone. */
  const [cue, setCue] = useState(0);
  const [engine, setEngine] = useState<Engine>();
  const [isTopGone, setTopGone] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const sounds = useRef<HTMLElement>(null);
  /** The query already counted, so Enter and a pause don't both send it. */
  const counted = useRef("");
  const set = sets.find(({ id }) => id === chosen)!;
  // One letter is the start of too many things.
  const asked = text.trim().length > 1 ? text.trim() : "";
  const answered = useMemo(
    () => (asked && engine ? engine.understand(asked, isTyping) : undefined),
    [asked, engine, isTyping],
  );
  const fits = answered?.fits;
  // An app has a use for all of the sounds, so it doesn't hide any.
  const isApp = answered?.first === "app";
  const isSearch = !!answered && !isApp;
  const found = isSearch
    ? cardsFor(answered.sounds.map(({ id }) => id)).slice(0, MOST)
    : cards;
  const best = isSearch ? answered.sounds[0]?.id : undefined;
  // The rest of the last row has the best one from other presets.
  const others =
    best && !(best in thingSounds)
      ? mixed
          .filter(({ id }) => id !== chosen)
          .slice(0, (3 - (found.length % 3)) % 3)
      : [];
  const shown = [
    ...found.map((card) => ({ card, of: set, isOther: false })),
    ...others.map((of) => ({ card: found[0], of, isOther: true })),
  ];
  const turn = useInTurn(FIRST_HEARD);
  useEffect(() => {
    prepareSome(chosen, SHARED);
  }, [chosen]);
  useEffect(() => {
    // Not with the page, as it's only for those who search.
    const load = () => void loadEngine().then(setEngine);
    const timer = setTimeout(load, 1500);
    const input = field.current!;
    input.addEventListener("focus", load, { once: true });
    return () => {
      clearTimeout(timer);
      input.removeEventListener("focus", load);
    };
  }, []);
  useEffect(() => {
    // The command is in view once: at the top, and then in the bar.
    const seen = new IntersectionObserver(([{ isIntersecting }]) =>
      setTopGone(!isIntersecting),
    );
    seen.observe(document.getElementById(GET_PRESET)!);
    return () => seen.disconnect();
  }, []);
  useWake();
  useEffect(() => {
    // Live results don't wait for Enter, so a pause is the search.
    if (!asked) {
      counted.current = "";
      return;
    }
    if (!engine) return;
    const query = asked;
    const timer = setTimeout(() => {
      if (counted.current === query) return;
      counted.current = query;
      // The words stay in the browser: only how it was asked, and what it found.
      track("library_search", {
        way: "typed",
        result: engine.understand(query, true).first,
      });
    }, 1500);
    return () => clearTimeout(timer);
  }, [asked, engine]);

  const choose = (id: string) => {
    choosePreset(id);
    playFile(id, "select");
    track("library_set", { set: id });
  };
  /** All of the cards, played by one of the presets further down. */
  const hearAll = (id: string) => {
    choose(id);
    if (!isApp) setText("");
    // Once they're all there again, or it ends up somewhere else.
    requestAnimationFrame(() => sounds.current?.scrollIntoView());
  };
  const surprise = (id: string) => {
    choosePreset(id);
    playAlone(fileOf(id, FIRST_HEARD));
    track("library_random", { set: id });
  };
  const write = (words: string) => {
    turn.stop();
    setTyping(true);
    setText(words);
  };
  const clear = () => {
    write("");
    field.current?.focus();
  };
  /** Someone's done typing, or took an example. */
  const answer = async (words: string, way: "typed" | "example") => {
    write(words);
    setTyping(false);
    // Nearly always there, and then it's still the press that plays it.
    const { understand } = engine ?? (await loadEngine());
    const { first, sounds, fits } = understand(words);
    const query = words.trim();
    // The words stay in the browser: only how it was asked, and what it found.
    if (counted.current !== query) {
      counted.current = query;
      track("library_search", { way, result: first });
    }
    if (first === "sound") {
      playFile(sounds[0].id in thingSounds ? THINGS : chosen, sounds[0].id);
      setCue((cue) => cue + 1);
    } else if (fits) {
      turn.play(fits.options.map(({ set }) => set.id));
      track("library_describe", { app: fits.kind ?? "other", way });
    }
    // The keyboard of a phone would be over it.
    if (matchMedia("(pointer: coarse)").matches) field.current?.blur();
    requestAnimationFrame(() => top.current?.scrollIntoView());
  };
  const get = (
    <CommandButton
      of={chosen}
      as="fits"
      className={cn(
        "h-10 pl-3 text-sm pointer-coarse:h-11",
        !isTopGone && "invisible opacity-0",
      )}
    />
  );
  const examples = (some: string[]) =>
    some.map((example) => (
      <button
        key={example}
        type="button"
        aria-pressed={text === example}
        onClick={() => answer(example, "example")}
        className={pillClass(text === example)}
      >
        {example}
      </button>
    ));

  const about = (
    <p className="text-[13px]/[1.5] text-balance text-muted-foreground">
      {set.about}
    </p>
  );

  const four = fits && (
    <Fits found={fits} turn={turn} chosen={chosen} onHearAll={hearAll} />
  );

  return (
    // The bar with the presets stays in view as far down as this goes.
    <div>
      <div
        ref={top}
        id="describe"
        role="search"
        className="relative mx-auto mt-14 w-full max-w-[480px] -scroll-mt-16"
      >
        <IconMagnifyingGlass
          size={18}
          className="pointer-events-none absolute top-1/2 left-4.5 -translate-y-1/2 text-muted-foreground"
        />
        <input
          ref={field}
          type="text"
          inputMode="search"
          enterKeyHint="search"
          aria-label="Search for a sound, or describe your app"
          placeholder="Search for a sound, or describe your app"
          autoComplete="off"
          spellCheck={false}
          maxLength={160}
          value={text}
          onChange={(e) => write(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") write("");
            // Enter can also be for a word that's still being composed.
            if (e.key === "Enter" && text.trim() && !e.nativeEvent.isComposing)
              answer(text, "typed");
          }}
          className="h-12 w-full rounded-full bg-control pr-12 pl-11.5 text-sm inner-ring transition-[background-color] duration-150 ease-out placeholder:text-sm placeholder:text-muted-foreground placeholder-shown:pr-4 hover:bg-control-hover pointer-coarse:text-base"
        />
        {text && (
          <button
            type="button"
            aria-label="Clear the search"
            onClick={clear}
            className={buttonClass(
              "icon",
              "absolute top-1/2 right-2 -translate-y-1/2 pointer-coarse:right-1",
            )}
          >
            <IconCrossMedium size={18} />
          </button>
        )}
      </div>
      <div
        role="group"
        aria-label="Examples"
        data-sound="none"
        className="flex flex-wrap justify-center gap-1 pt-3 max-sm:[&>:last-child]:hidden"
      >
        {examples(EXAMPLES)}
      </div>

      {/* It stays in view, to hear the same thing from another preset. */}
      <div data-sound="none" className={cn(topBarClass, "mt-6")}>
        <div className="max-lg:hidden">{about}</div>
        <div
          onPointerEnter={prepareChoosing}
          onFocus={prepareChoosing}
          className="flex items-center gap-2"
        >
          <SoundMenu
            label="Preset"
            listLabel="Presets"
            groups={GROUPS}
            value={chosen}
            nameOf={nameOf}
            onChange={choose}
            className="flex-1 lg:w-65 lg:flex-none"
            buttonClassName="flex h-10 w-full items-center justify-between rounded-full bg-control pr-3 pl-4.5 text-sm inner-ring transition-[background-color] duration-150 ease-out hover:bg-control-hover aria-expanded:bg-control-hover pointer-coarse:h-11"
            // Grows out of the arrow in the button, and goes back into it.
            menuClassName="w-full origin-[calc(100%-21px)_-26px] starting:scale-90 [&.hidden]:scale-90 [&_[role=group]>[aria-hidden]]:pl-3.5 [&_[role=option]]:pr-2 [&_[role=option]]:pl-3.5"
          >
            {({ open, instant }) => (
              <>
                <span className="text-muted-foreground">Preset</span>
                <span className="flex items-center gap-1.5">
                  {set.name}
                  <IconChevronDownMedium
                    size={18}
                    className={cn(
                      "text-muted-foreground transition-[rotate] ease-out",
                      instant
                        ? "duration-0"
                        : open
                          ? "duration-180"
                          : "duration-120",
                      open && "rotate-180",
                    )}
                  />
                </span>
              </>
            )}
          </SoundMenu>
          <RandomButton
            chosen={chosen}
            onPick={surprise}
            className="h-10 text-sm max-sm:w-10 max-sm:px-0 sm:pl-3 pointer-coarse:h-11 max-sm:pointer-coarse:w-11"
          />
          <MuteButton className="-mr-1 size-9 lg:hidden pointer-coarse:size-11" />
        </div>
        <div className="flex items-center justify-end gap-2 max-lg:hidden">
          {get}
          <MuteButton className="-mr-2 size-9 pointer-coarse:size-11" />
        </div>
      </div>
      <div className="flex items-center justify-between gap-6 pt-1 pb-4 lg:hidden">
        {about}
        <div className="max-sm:hidden">{get}</div>
      </div>

      <p aria-live="polite" className="sr-only">
        {isApp ? "Four presets that fit" : isSearch && `${found.length} found`}
      </p>
      {isApp && four}

      <section
        ref={sounds}
        aria-labelledby="sounds-title"
        className={cn(isApp && "pt-28")}
      >
        <h2
          id="sounds-title"
          className={isApp ? cn(h2Class, "pb-8 text-center") : "sr-only"}
        >
          {isApp ? `${set.name}, in every control` : `${set.name} UI sounds`}
        </h2>
        <Shelf
          items={shown}
          keyOf={({ card, of, isOther }) => card.title + (isOther ? of.id : "")}
          first={12}
          isOpen={isSearch}
          what="examples"
        >
          {({ card, of, isOther }) => {
            const isThing = card.sounds[0] in thingSounds;
            return (
              <SoundCard
                card={card}
                from={isThing ? THINGS : of.id}
                made={isThing ? thingSounds : of.sounds}
                other={isOther ? of.name : undefined}
                cue={!isOther && best && card.best === best ? cue : 0}
              />
            );
          }}
        </Shelf>
        {best && kinds[best] && (
          <div className="flex justify-center pt-6">
            <Link href={kinds[best]} className={buttonClass("quiet")}>
              Hear it from all {sets.length} presets
            </Link>
          </div>
        )}
        {!found.length && (
          <div className="flex h-80 flex-col items-center justify-center gap-4 rounded-card bg-card text-center">
            <p className="px-6 text-body">
              <span className="block text-foreground">
                Nothing for “{asked}” yet
              </span>
              Say what happens in your app, or how it should sound.
            </p>
            <div
              data-sound="none"
              className="flex flex-wrap justify-center gap-1 px-6"
            >
              {examples(USUAL)}
            </div>
            <button
              type="button"
              onClick={clear}
              className={buttonClass("quiet")}
            >
              Show everything
            </button>
          </div>
        )}
      </section>

      {isSearch && fits && <div className="pt-20">{four}</div>}

      {/* Hidden and still there, so that a search doesn't fold them again. */}
      <section
        hidden={isSearch}
        aria-labelledby="presets-title"
        className="pt-28"
      >
        <div className="pb-8 text-center">
          <h2 id="presets-title" className={h2Class}>
            Which sounds suit your app?
          </h2>
          <p className="mx-auto max-w-md pt-3 text-body text-balance">
            Every preset has the same {moments.length} sounds. To add one to
            your app, copy its command into your terminal. Not sure which?{" "}
            <a
              href="#describe"
              onClick={(event) => {
                // Going to it as a link would take the focus away again.
                event.preventDefault();
                top.current?.scrollIntoView();
                field.current?.focus({ preventScroll: true });
              }}
              className={textLinkClass}
            >
              Describe your app
            </a>{" "}
            to hear four that fit.
          </p>
        </div>
        <Shelf
          items={mixed}
          keyOf={({ id }) => id}
          first={12}
          isOpen={false}
          what="presets"
        >
          {(one) => (
            <PresetCard
              set={one}
              isChosen={one.id === chosen}
              onHearAll={hearAll}
            />
          )}
        </Shelf>
      </section>

      <section
        hidden={isSearch}
        aria-labelledby="things-title"
        className="pt-28"
      >
        <div className="pb-8 text-center">
          <h2 id="things-title" className={h2Class}>
            Real things, for real controls
          </h2>
          <p className="mx-auto max-w-md pt-3 text-body text-balance">
            {things.length} sounds of drawers, switches, paper and keys, made
            from recordings. They go with any preset.{" "}
            <DownloadLink of={THINGS} className={textLinkClass}>
              Download them all
            </DownloadLink>
            .
          </p>
        </div>
        <Shelf
          items={thingCards}
          keyOf={({ title }) => title}
          first={6}
          isOpen={false}
          what="real things"
        >
          {(card) => <SoundCard card={card} from={THINGS} made={thingSounds} />}
        </Shelf>
      </section>
    </div>
  );
}
