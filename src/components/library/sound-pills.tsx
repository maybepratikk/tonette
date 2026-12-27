import { moments, things } from "@/lib/library/library";
import { cn } from "@/lib/utils";

const names = new Map(
  [...moments, ...things].map(({ id, name }) => [id, name]),
);

/**
 * One of a few in the corner of a card, with its text under the title's. In a
 * narrow card the text stays whole and centred, and takes from the padding.
 */
export const pillClass = (isChosen: boolean) =>
  cn(
    "flex h-8 min-w-0 items-center justify-center rounded-full px-2.5 text-xs whitespace-nowrap transition-[background-color,color,scale] duration-150 ease-out active:scale-[0.97] pointer-coarse:h-10 pointer-coarse:px-3.5",
    isChosen
      ? "bg-control text-foreground"
      : "text-muted-foreground hover:text-foreground",
  );

/** The sounds of a card, to hear one by one. */
export function SoundPills({
  of,
  sounds,
  heard,
  onPlay,
}: {
  /** Whose they are, when the card has another one's name. */
  of?: string;
  sounds: string[];
  heard: string;
  onPlay: (sound: string) => void;
}) {
  return (
    <div className="flex min-w-0">
      {sounds.map((sound) => (
        <button
          key={sound}
          type="button"
          aria-label={`Play ${of ? `${of}’s ` : ""}${sound.replaceAll("-", " ")}`}
          aria-pressed={sound === heard}
          onClick={() => onPlay(sound)}
          className={pillClass(sound === heard)}
          // A long one would give more of its padding than a short one.
          style={{ flexShrink: 100 / names.get(sound)!.length }}
        >
          {names.get(sound)}
        </button>
      ))}
    </div>
  );
}
