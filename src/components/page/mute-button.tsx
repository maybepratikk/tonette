"use client";

import { useSyncExternalStore } from "react";
import { IconVolumeFull, IconVolumeOff } from "@/components/icons";
import { track } from "@/lib/site/track";
import { cn } from "@/lib/utils";
import { isMuted, onSettings, setMuted } from "../../../runtime/sounds";

/** Turns every sound on the page off, and keeps it that way. */
export function MuteButton({ className }: { className?: string }) {
  const muted = useSyncExternalStore(onSettings, isMuted, () => false);
  const Icon = muted ? IconVolumeOff : IconVolumeFull;
  return (
    <button
      type="button"
      aria-pressed={muted}
      aria-label="Mute the page"
      title={muted ? "Turn sounds back on" : "Mute the page"}
      onClick={() => {
        setMuted(!muted);
        track(muted ? "unmute" : "mute");
      }}
      className={cn(
        "flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground",
        className,
      )}
    >
      <Icon size={18} />
    </button>
  );
}
