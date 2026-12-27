"use client";

import type { ReactNode } from "react";
import { IconArrowInbox } from "@/components/icons";
import { Agents } from "@/components/library/agents";
import { CommandButton } from "@/components/library/command";
import { Menu, rowClass } from "@/components/library/menu";
import { useChosenPreset } from "@/lib/library/chosen-preset";
import {
  ALL,
  packOf,
  packSize,
  sets,
  THINGS,
  type SetId,
} from "@/lib/library/library";
import { track } from "@/lib/site/track";

// The ways to get the sounds: an agent that adds them, a command, or a zip. Each
// is one press, from a short list under its button or right where a preset is.

export const ConnectMenu = ({
  siteUrl,
  className,
  children,
}: {
  siteUrl: string;
  className?: string;
  children: ReactNode;
}) => (
  <Menu
    id="connect-agent"
    as="quiet"
    atEnd
    className={className}
    button={children}
    note="Then ask it to suggest sounds for your app."
  >
    <Agents siteUrl={siteUrl} />
  </Menu>
);

/** The command at the top, which the bar further down goes by. */
export const GET_PRESET = "get-preset";

const nameOf = (id: SetId) => sets.find((set) => set.id === id)?.name;
const whatIs = (id: SetId) =>
  id === ALL
    ? `all ${sets.length} presets`
    : id === THINGS
      ? "the real things"
      : nameOf(id);

/** Downloads a preset, or all of them, the moment it's pressed. */
export function DownloadLink({
  of,
  className,
  children,
}: {
  of: SetId;
  className?: string;
  children: ReactNode;
}) {
  const said = `Download ${whatIs(of)}, ${packSize(of)}`;
  return (
    <a
      href={packOf(of)}
      download
      aria-label={said}
      title={said}
      onClick={() => track("library_download", { set: of })}
      className={className}
    >
      {children}
    </a>
  );
}

/** The preset that's chosen further down, to add it or to have its files. */
export function GetPreset() {
  const chosen = useChosenPreset();
  return (
    <div className="flex flex-wrap justify-center gap-2 pt-3">
      <CommandButton
        id={GET_PRESET}
        of={chosen}
        className="h-10 pr-4.5 pl-3.5 text-sm pointer-coarse:h-11"
      />
      <Menu
        id="download-sounds"
        as="quiet"
        className="h-10 pr-4.5 pl-3.5 text-sm pointer-coarse:h-11"
        button={
          <>
            <IconArrowInbox size={18} />
            Download
          </>
        }
        note="For apps that aren’t on the web, games and videos. In a web app, the command also brings Tonette’s side panel."
      >
        <ul className="flex flex-col gap-1">
          {[chosen, ALL].map((id) => (
            <li key={id}>
              <DownloadLink of={id} className={rowClass}>
                {id === ALL ? `All ${sets.length}` : nameOf(id)} as MP3
                <span className="ml-auto flex items-center gap-1.5 text-[13px] text-muted-foreground tabular-nums">
                  {packSize(id)}
                  <IconArrowInbox size={18} />
                </span>
              </DownloadLink>
            </li>
          ))}
        </ul>
      </Menu>
    </div>
  );
}
