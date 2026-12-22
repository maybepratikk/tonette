"use client";

import { IconArrowDownWall } from "@/components/icons";
import { useSyncExternalStore, type ReactNode } from "react";
import { buttonClass } from "@/components/button";
import { CopyButton } from "@/components/copy-button";
import { Segmented } from "@/components/segmented";
import { download, downloadWav } from "@/lib/download";
import { consoleCode, fileCode } from "@/lib/export";
import { installCommand, managers, packageUrl } from "@/lib/install";
import { packageName } from "@/lib/site";
import { soundIds, soundNames, type SoundId } from "@/lib/sounds";
import { setManager, useStudio } from "@/lib/store";

const MANAGERS = managers.map((value) => ({ value, label: value }));

const useOrigin = () =>
  useSyncExternalStore(
    () => () => {},
    () => location.origin,
    () => "",
  );

const usage = (id: SoundId) => `import { play } from "${packageName}";

// The button moves with the sound. Leave "on" out if not.
<button onClick={(e) => play("${id}", { on: e.currentTarget })}>
  Save
</button>`;

function Code({ label, children }: { label: string; children: string }) {
  return (
    <pre
      tabIndex={0}
      aria-label={label}
      className="max-h-40 quiet-scrollbar overflow-auto rounded-3xl px-5 py-4 font-mono text-xs/[1.7] text-foreground focus-visible:halo-inside"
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

/** The edited sounds as a package to install, or as plain files. */
export function Install() {
  const { sounds, active, manager } = useStudio();
  const origin = useOrigin();
  const command = installCommand(manager, sounds, origin);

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
            Every sound here as a package, with its motion and your edits. The
            edits are written into the address, so change a sound and run the
            new command to update.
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
            title="Package file"
            about="The same package to keep with your code."
          >
            <a
              href={packageUrl(sounds, origin)}
              download={`${packageName}.tgz`}
              className={buttonClass("quiet")}
            >
              <IconArrowDownWall size={14} />
              .tgz
            </a>
          </Row>
          <Row
            title="One file"
            about="Every sound in TypeScript, nothing to install."
          >
            <CopyButton label="Copy" text={() => fileCode(sounds)} />
            <button
              type="button"
              onClick={() =>
                download(
                  `${packageName}.ts`,
                  new Blob([fileCode(sounds)], { type: "text/plain" }),
                )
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
