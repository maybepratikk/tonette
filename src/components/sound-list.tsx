"use client";

import { buttonClass } from "@/components/button";
import { IconArrowInbox, IconPlay } from "@/components/icons";
import { downloadWav } from "@/lib/download";
import type { LibrarySound } from "@/lib/library";
import { originals } from "@/lib/sounds";
import { playOther } from "@/lib/store";
import { track } from "@/lib/track";

/** Some of the sounds as they come, to hear and to save. */
export function SoundList({ sounds }: { sounds: LibrarySound[] }) {
  return (
    <ul className="flex flex-col gap-4">
      {sounds.map(({ id, name, about, lasts }) => (
        <li
          key={id}
          className="grid grid-cols-[136px_1fr_auto] items-start gap-x-3"
        >
          <button
            type="button"
            aria-label={`Play ${name}`}
            onClick={() => {
              playOther(originals[id]);
              track("sound_play", { sound: id });
            }}
            className={buttonClass("quiet", "justify-self-start pl-2.5")}
          >
            <IconPlay size={18} />
            {name}
          </button>
          <p className="text-body text-pretty">
            {about}
            <span className="block text-xs/[1.7] tabular-nums">
              <code className="font-mono">{id}</code>, {lasts.toFixed(2)} s
            </span>
          </p>
          <button
            type="button"
            aria-label={`Download ${name} as a WAV file`}
            title="Download as a WAV file"
            onClick={() => {
              downloadWav(id, originals[id]);
              track("sound_download", { sound: name });
            }}
            className={buttonClass("icon")}
          >
            <IconArrowInbox size={18} />
          </button>
        </li>
      ))}
    </ul>
  );
}
