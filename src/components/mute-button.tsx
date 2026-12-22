"use client";

import { useSyncExternalStore } from "react";
import { IconVolumeFull, IconVolumeOff } from "@/components/icons";
import { cn } from "@/lib/utils";
import { isMuted, onMuted, setMuted } from "../../toolbar/sounds";

/** Turns every sound on the page off, and keeps it that way. */
export function MuteButton({ className }: { className?: string }) {
  const muted = useSyncExternalStore(onMuted, isMuted, () => false);
  const Icon = muted ? IconVolumeOff : IconVolumeFull;
  return (
    <button
      type="button"
      aria-pressed={muted}
      aria-label="Mute the page"
      title={muted ? "Turn sounds back on" : "Mute the page"}
      onClick={() => setMuted(!muted)}
      className={cn(
        "flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground",
        className,
      )}
    >
      <Icon size={16} />
    </button>
  );
}
