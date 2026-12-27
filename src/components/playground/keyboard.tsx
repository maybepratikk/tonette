"use client";

import { useEffect, useRef } from "react";
import styles from "@/components/playground/keyboard.module.css";
import { Inner, sceneClass, useStage } from "@/components/playground/scene";
import { sound, usePlayground } from "@/lib/site/playground";
import { cn } from "@/lib/utils";

// A letter's width, in the scene's pixels.
const UNIT = 44;

type Kind = "letter" | "side" | "enter" | "space";
interface Key {
  /** What a real keyboard calls it. */
  code: string;
  label: string;
  wide: number;
  kind: Kind;
}

const letters = (text: string): Key[] =>
  [...text].map((label) => ({
    code: `Key${label}`,
    label,
    wide: 1,
    kind: "letter",
  }));
const side = (code: string, label: string, wide: number): Key => ({
  code,
  label,
  wide,
  kind: "side",
});

const rows: Key[][] = [
  [
    side("Tab", "tab", 1),
    ...letters("QWERTYUIOP"),
    side("Backspace", "del", 1),
  ],
  [
    side("CapsLock", "caps", 1.25),
    ...letters("ASDFGHJKL"),
    { code: "Enter", label: "enter", wide: 1.75, kind: "enter" },
  ],
  [
    side("ShiftLeft", "shift", 1.75),
    ...letters("ZXCVBNM"),
    { code: "Comma", label: ",", wide: 1, kind: "letter" },
    { code: "Period", label: ".", wide: 1, kind: "letter" },
    side("ShiftRight", "shift", 1.25),
  ],
  [
    side("ControlLeft", "ctrl", 1.25),
    side("AltLeft", "alt", 1.25),
    side("MetaLeft", "cmd", 1.25),
    { code: "Space", label: "", wide: 4.5, kind: "space" },
    side("MetaRight", "cmd", 1.25),
    side("AltRight", "alt", 1.25),
    side("ControlRight", "ctrl", 1.25),
  ],
];
const WIDE = 12 * UNIT;
const HIGH = rows.length * UNIT;

const keys = rows.flatMap((row, y) => {
  let x = 0;
  return row.map((key) => {
    const left = x;
    x += key.wide * UNIT;
    // Each has its own place, and so sounds a little of its own.
    const at = (left + (key.wide * UNIT) / 2) / WIDE;
    const up = (3 - y) * 0.7 + (((left / UNIT) * 7) % 1.7);
    return { ...key, left, top: y * UNIT, at: at * 2 - 1, up };
  });
});
const byCode = new Map(keys.map((key) => [key.code, key]));

const TYPED = "input, textarea, select, button, a, [contenteditable]";

export function Keyboard() {
  const { box, inner } = useStage(600);
  const caps = useRef(new Map<string, HTMLElement>());
  const down = useRef(new Set<string>());
  const fingers = useRef(new Map<number, string>());
  const { example } = usePlayground();

  const press = (code: string) => {
    const key = byCode.get(code);
    if (!key || down.current.has(code)) return;
    down.current.add(code);
    caps.current.get(code)!.dataset.down = "";
    const voice =
      key.kind === "space" ? "space" : key.kind === "enter" ? "enter" : "key";
    sound("keyboard", voice, { up: key.up, at: key.at });
  };
  const release = (code: string) => {
    const key = byCode.get(code);
    if (!key || !down.current.delete(code)) return;
    delete caps.current.get(code)!.dataset.down;
    // The way back up: lighter, and higher.
    sound("keyboard", "key", { up: key.up + 5, at: key.at, force: 0.28 });
  };

  // Your own keys, when this is what you're playing with.
  useEffect(() => {
    if (example !== "keyboard") return;
    const held = down.current;
    const onDown = (e: KeyboardEvent) => {
      const target = e.target as Element;
      const mine = box.current!.contains(target);
      if (!mine && target.closest(TYPED)) return;
      if (e.repeat || !byCode.has(e.code)) {
        if (mine && e.code === "Space") e.preventDefault();
        return;
      }
      // A shortcut is meant for the browser, and Tab for moving on.
      if (e.code === "Tab" || (!mine && e.code === "Space")) return;
      if (mine && e.code === "Space") e.preventDefault();
      press(e.code);
    };
    const onUp = (e: KeyboardEvent) => {
      release(e.code);
      // A Mac doesn't say when a key goes up while Command is down.
      if (e.key === "Meta") held.forEach(release);
    };
    const all = () => held.forEach(release);
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", all);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", all);
      all();
    };
  }, [example, box]);

  const lift = (e: React.PointerEvent) => {
    const code = fingers.current.get(e.pointerId);
    fingers.current.delete(e.pointerId);
    if (code) release(code);
  };

  return (
    <div
      ref={box}
      role="group"
      tabIndex={0}
      aria-label="A keyboard. It types along with yours."
      className={cn(sceneClass, "rounded-t-3xl focus-visible:halo-inside")}
      onPointerUp={lift}
      onPointerCancel={lift}
    >
      <Inner ref={inner}>
        <div
          className={styles.board}
          style={{
            width: WIDE + 28,
            height: HIGH + 28,
            left: -WIDE / 2 - 14,
            top: -HIGH / 2 - 14,
          }}
        >
          <div className={styles.well}>
            {keys.map(({ code, label, wide, kind, left, top }) => (
              <div
                key={code}
                ref={(el) => {
                  if (el) caps.current.set(code, el);
                }}
                className={cn(styles.cap, styles[kind])}
                style={{ left, top, width: wide * UNIT, height: UNIT }}
                onPointerDown={(e) => {
                  if (e.button) return;
                  fingers.current.set(e.pointerId, code);
                  press(code);
                }}
                onPointerLeave={lift}
              >
                <div className={styles.skirt}>
                  <div className={styles.face}>{label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Inner>
    </div>
  );
}
