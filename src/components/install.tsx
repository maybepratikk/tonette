"use client";

import { IconArrowDownWall } from "@/components/icons";
import type { ReactNode } from "react";
import { buttonClass } from "@/components/button";
import { CopyButton } from "@/components/copy-button";
import { Segmented } from "@/components/segmented";
import { download, downloadWav } from "@/lib/download";
import { consoleCode, fileCode } from "@/lib/export";
import { installCommand, managers } from "@/lib/install";
import { installPrompt, soundsFile } from "@/lib/prompt";
import { packageName } from "@/lib/site";
import { soundIds, soundNames, type SoundId } from "@/lib/sounds";
import { setManager, useStudio } from "@/lib/store";
import { cn } from "@/lib/utils";

const MANAGERS = managers.map((value) => ({ value, label: value }));

const layout = `import { Sounds } from "${packageName}";
import { sounds } from "./sounds";

// Once, in your layout, after the rest of the page.
<Sounds sounds={sounds} />`;

const usage = (id: SoundId) => `import { play } from "${packageName}";

play((await save()) ? "success" : "failure");

// An element can move with a sound.
play("${id}", { on: button });`;

const text = (code: string) => new Blob([code], { type: "text/plain" });

function Code({
  label,
  wrap = false,
  children,
}: {
  label: string;
  /** For words, which read badly on one long line. */
  wrap?: boolean;
  children: string;
}) {
  return (
    <pre
      tabIndex={0}
      aria-label={label}
      className={cn(
        "max-h-40 quiet-scrollbar overflow-auto rounded-3xl px-5 py-4 font-mono text-xs/[1.7] text-foreground focus-visible:halo-inside",
        wrap && "whitespace-pre-wrap",
      )}
    >
      <code>{children}</code>
    </pre>
  );
}

function Row({
  title,
  about,
  children,
}: {
  title: string;
  about: string;
  children: ReactNode;
}) {
  return (
    <li className="flex items-center justify-between gap-6 border-t py-4 max-sm:flex-col max-sm:items-start max-sm:gap-3">
      <div>
        <h3 className="text-sm/[1.5]">{title}</h3>
        <p className="text-body text-pretty">{about}</p>
      </div>
      <div className="flex shrink-0 gap-2">{children}</div>
    </li>
  );
}

/** The edited sounds for someone's project: as a prompt, or by hand. */
export function Install() {
  const { sounds, active, manager } = useStudio();
  const prompt = installPrompt(sounds);
  const command = installCommand(manager);

  return (
    <section
      id="install"
      aria-labelledby="install-title"
      className="flex flex-col gap-10"
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="install-title" className="text-title">
            Install
          </h2>
          <p className="text-body text-pretty">
            Paste this to your coding agent. It adds all {soundIds.length}{" "}
            sounds to your React app as you designed them, and a panel on
            localhost to change them later. Then it suggests where others could
            play, and you choose. Changed something here? Copy it again to
            update.
          </p>
        </div>

        <div className="overflow-hidden rounded-3xl bg-card">
          <div className="flex items-center justify-between border-b p-3 pl-5">
            <span className="text-sm/[1.5]">Prompt</span>
            <CopyButton
              variant="primary"
              label="Copy prompt"
              text={() => prompt}
            />
          </div>
          <Code label="The prompt" wrap>
            {prompt}
          </Code>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-title">By hand</h2>
          <p className="text-body text-pretty">
            Install the package, save your sounds next to your layout, and add
            one line to it.
          </p>
        </div>

        <div className="overflow-hidden rounded-3xl bg-card">
          <div className="flex items-center justify-between border-b p-3">
            <Segmented
              label="Package manager"
              options={MANAGERS}
              value={manager}
              onChange={setManager}
              bare
              className="w-60"
            />
            <CopyButton label="Copy" text={() => command} />
          </div>
          <Code label="Install command">{command}</Code>
        </div>

        <div className="overflow-hidden rounded-3xl bg-card">
          <div className="flex items-center justify-between border-b p-3 pl-5">
            <span className="text-sm/[1.5]">sounds.ts</span>
            <div className="flex gap-2">
              <CopyButton label="Copy" text={() => soundsFile(sounds)} />
              <button
                type="button"
                aria-label="Download sounds.ts"
                onClick={() => download("sounds.ts", text(soundsFile(sounds)))}
                className={buttonClass("quiet")}
              >
                <IconArrowDownWall size={14} />
                .ts
              </button>
            </div>
          </div>
          <Code label="Your sounds">{soundsFile(sounds)}</Code>
        </div>

        <div className="overflow-hidden rounded-3xl bg-card">
          <Code label="How to add the sounds to your layout">{layout}</Code>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-title">Play one yourself</h2>
          <p className="text-body text-pretty">
            Buttons, switches, menus and the like sound by themselves. For what
            can’t be seen from outside, like whether a save worked, play a sound
            by its name.
          </p>
        </div>

        <div className="overflow-hidden rounded-3xl bg-card">
          <Code label="How to play a sound">{usage(active)}</Code>
        </div>

        <p className="text-body text-pretty">
          The names are{" "}
          {soundIds.map((id, i) => (
            <span key={id}>
              <code className="font-mono text-xs text-foreground">{id}</code>
              {i < soundIds.length - 2
                ? ", "
                : i === soundIds.length - 2
                  ? " and "
                  : "."}
            </span>
          ))}{" "}
          Add{" "}
          <code className="font-mono text-xs whitespace-nowrap text-foreground">
            {"{ transpose: -5 }"}
          </code>{" "}
          after a name to play it lower.
        </p>
      </div>

      <div className="flex flex-col gap-4">
        <h2 className="text-title">Other ways to take it</h2>
        <ul className="border-b">
          <Row
            title="One file"
            about="Every sound and what plays it in TypeScript, nothing to install."
          >
            <CopyButton label="Copy" text={() => fileCode(sounds)} />
            <button
              type="button"
              aria-label={`Download ${packageName}.ts`}
              onClick={() =>
                download(`${packageName}.ts`, text(fileCode(sounds)))
              }
              className={buttonClass("quiet")}
            >
              <IconArrowDownWall size={14} />
              .ts
            </button>
          </Row>
          <Row
            title="Audio"
            about={`${soundNames[active]} as a sound file, for apps and video.`}
          >
            <button
              type="button"
              onClick={() => downloadWav(active, sounds[active])}
              className={buttonClass("quiet")}
            >
              <IconArrowDownWall size={14} />
              .wav
            </button>
          </Row>
          <Row
            title="Try it on a live site"
            about="Paste into any site’s console: buttons, switches, menus and typing each play their own sound until you reload."
          >
            <CopyButton label="Copy" text={() => consoleCode(sounds)} />
          </Row>
        </ul>
      </div>
    </section>
  );
}
