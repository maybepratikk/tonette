"use client";

import { useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import {
  IconDice1,
  IconDice2,
  IconDice3,
  IconDice4,
  IconDice5,
  IconDice6,
} from "@/components/icons";
import { sets, type SetId } from "@/lib/library/library";
import { prepareSome } from "@/lib/library/library-player";

/** In an order where the next is never the other side of the one before. */
const FACES = [
  IconDice5,
  IconDice3,
  IconDice6,
  IconDice2,
  IconDice4,
  IconDice1,
];
/** What a preset is heard by when it comes up: it says the most. */
export const FIRST_HEARD = "success";

/** Picks a preset nobody chose. All of them come up before one does again. */
export function RandomButton({
  chosen,
  onPick,
  className,
}: {
  chosen: SetId;
  onPick: (id: SetId) => void;
  className?: string;
}) {
  const [rolls, setRolls] = useState(0);
  const left = useRef<SetId[]>([]);
  const next = useRef<SetId>(undefined);

  /** Ahead of the press, so that it's heard at once. */
  const draw = (now: SetId) => {
    if (next.current && next.current !== now) return next.current;
    const others = () => left.current.filter((id) => id !== now);
    if (!others().length) left.current = sets.map(({ id }) => id);
    const some = others();
    const id = some[Math.floor(Math.random() * some.length)];
    left.current = some.filter((one) => one !== id);
    next.current = id;
    prepareSome(id, [FIRST_HEARD]);
    return id;
  };
  const roll = () => {
    const id = draw(chosen);
    next.current = undefined;
    setRolls(rolls + 1);
    onPick(id);
    draw(id);
  };

  const Face = FACES[rolls % FACES.length];
  return (
    <button
      type="button"
      title="Random preset"
      onPointerEnter={() => draw(chosen)}
      onFocus={() => draw(chosen)}
      onClick={roll}
      className={buttonClass("quiet", className)}
    >
      <span
        className="transition-[rotate] duration-250 ease-drawer"
        style={{ rotate: `${rolls * 90}deg` }}
      >
        <Face size={18} className="block" />
      </span>
      <span className="max-sm:sr-only">Random</span>
      <span aria-live="polite" className="sr-only">
        {rolls > 0 && sets.find(({ id }) => id === chosen)!.name}
      </span>
    </button>
  );
}
