"use client";

import { useEffect, useRef, useState } from "react";
import { paint, steel } from "@/components/playground/colours";
import { isStill, Spring, useLoop } from "@/components/playground/loop";
import { photos } from "@/components/playground/photos";
import {
  Drawing,
  Inner,
  sceneClass,
  useStage,
} from "@/components/playground/scene";
import { sound } from "@/lib/site/playground";
import { cn } from "@/lib/utils";

const SLOT = 32;
const PHOTO = { w: 100, h: 120 };
const OUT = 1100;
const DEVELOP = 4200;
// Where the earlier ones lie.
const TABLE = [
  { x: -178, y: 62, turn: -9 },
  { x: 180, y: 58, turn: 7 },
  { x: -168, y: 104, turn: 6 },
  { x: 172, y: 106, turn: -5 },
];
const BLADES = [...Array(6).keys()];

interface Photo {
  id: number;
  picture: number;
  /** Its place on the table, once it's there. */
  spot: number | null;
}

// Two from before, so there's something to see.
const EARLIER: Photo[] = [
  { id: -2, picture: 2, spot: 0 },
  { id: -1, picture: 3, spot: 1 },
];

interface Print {
  x: Spring;
  y: Spring;
  turn: Spring;
  /** Milliseconds since the shutter. */
  age: number;
  laid: boolean;
}

export function Camera() {
  const { box, inner } = useStage(510);
  const [taken, setTaken] = useState(EARLIER);
  const [down, setDown] = useState(false);
  const prints = useRef(new Map<number, Print>());
  const blades = useRef<(SVGGElement | null)[]>([]);
  const flash = useRef<SVGGElement>(null);
  const body = useRef<SVGGElement>(null);
  const shot = useRef({
    age: Infinity,
    shake: new Spring(0, 0.16, 0.35),
    next: 0,
    spot: 2,
    sounded: true,
  });

  const wake = useLoop(box, (seconds) => {
    const now = shot.current;
    let moving = now.shake.step(seconds);
    if (now.age < OUT + 400) {
      now.age += seconds * 1000;
      moving = true;
    }
    if (!now.sounded && now.age > 170) {
      now.sounded = true;
      sound("camera", "motor");
    }
    // Shut for a moment, and open again.
    const shut = Math.max(0, 1 - Math.abs(now.age - 55) / 55);
    blades.current.forEach((blade, i) =>
      blade!.setAttribute(
        "transform",
        `rotate(${i * 60 + shut * 24}) translate(0 ${-13 * (1 - shut)})`,
      ),
    );
    const light = now.age < 260 ? (1 - now.age / 260) ** 2 : 0;
    flash.current!.setAttribute("opacity", `${light * (isStill() ? 0.3 : 1)}`);
    // The motor can be felt.
    const buzz =
      now.age > 170 && now.age < OUT && !isStill()
        ? Math.sin(now.age * 0.35) * 0.35
        : 0;
    body.current!.setAttribute(
      "transform",
      `translate(${buzz} ${now.shake.value})`,
    );

    for (const [id, print] of prints.current) {
      const { x, y, turn } = print;
      print.age += seconds * 1000;
      if (print.age < DEVELOP) moving = true;
      if (!print.laid) {
        // Out at the motor's even pace, with a little less at the end.
        const part = Math.min(Math.max((print.age - 170) / (OUT - 170), 0), 1);
        y.jump(SLOT - PHOTO.h / 2 + (PHOTO.h - 9) * (1 - (1 - part) ** 1.25));
      }
      for (const spring of [x, y, turn])
        if (spring.step(seconds)) moving = true;
      const photo = box.current!.querySelector(`[data-photo="${id}"]`);
      photo?.setAttribute(
        "transform",
        `translate(${x.value} ${y.value}) rotate(${turn.value})`,
      );
      const part = Math.min(
        Math.max((print.age - 700) / (DEVELOP - 700), 0),
        1,
      );
      photo
        ?.querySelector("[data-veil]")
        ?.setAttribute("opacity", `${(1 - part) ** 1.6}`);
    }
    return moving;
  });
  useEffect(() => {
    if (!prints.current.size)
      EARLIER.forEach(({ id, spot }) => {
        const { x, y, turn } = TABLE[spot!];
        prints.current.set(id, {
          x: new Spring(x, 0.5, 0.82),
          y: new Spring(y, 0.5, 0.82),
          turn: new Spring(turn, 0.55, 0.75),
          age: DEVELOP,
          laid: true,
        });
      });
    wake.current();
  }, [taken, wake]);

  /** Puts the photo that's in the slot on the table. */
  const lay = (from: Photo[]) => {
    const last = from.find(({ spot }) => spot === null);
    if (!last) return from;
    const spot = shot.current.spot++ % TABLE.length;
    const print = prints.current.get(last.id)!;
    const to = TABLE[spot];
    print.laid = true;
    for (const key of ["x", "y", "turn"] as const)
      if (isStill()) print[key].jump(to[key]);
      else print[key].target = to[key];
    sound("camera", "photo", { at: to.x / 240 });
    // The one that was there goes under it.
    return from
      .filter((photo) => photo.spot !== spot)
      .map((photo) => (photo === last ? { ...photo, spot } : photo));
  };

  const shoot = () => {
    const now = shot.current;
    if (now.age < OUT) return;
    const id = now.next++;
    prints.current.set(id, {
      x: new Spring(0, 0.5, 0.82),
      y: new Spring(SLOT - PHOTO.h / 2, 0.5, 0.82),
      turn: new Spring(0, 0.55, 0.75),
      age: 0,
      laid: false,
    });
    now.age = 0;
    now.sounded = false;
    if (!isStill()) now.shake.velocity = 60;
    const rest = lay(taken);
    for (const key of prints.current.keys())
      if (key !== id && !rest.some((photo) => photo.id === key))
        prints.current.delete(key);
    setTaken([...rest, { id, picture: id % photos.length, spot: null }]);
    sound("camera", "shutter");
    wake.current();
  };

  const picture = ({ id, picture }: Photo) => (
    <g
      key={id}
      data-photo={id}
      transform={`translate(0 ${SLOT - PHOTO.h / 2})`}
    >
      <rect
        x={-PHOTO.w / 2 + 2}
        y={-PHOTO.h / 2 + 4}
        width={PHOTO.w}
        height={PHOTO.h}
        rx="4"
        fill="#000"
        opacity="0.28"
      />
      <rect
        x={-PHOTO.w / 2}
        y={-PHOTO.h / 2}
        width={PHOTO.w}
        height={PHOTO.h}
        rx="3"
        fill="url(#camera-paper)"
      />
      <svg x="-42" y="-52" width="84" height="84" viewBox="0 0 90 90">
        {photos[picture].art}
        <rect data-veil="" width="90" height="90" fill="#59635c" />
        <path d="M0 0H62L20 90H0Z" fill="#fff" opacity="0.07" />
        <rect
          x="0.5"
          y="0.5"
          width="89"
          height="89"
          fill="none"
          stroke="#000"
          strokeOpacity="0.18"
        />
      </svg>
    </g>
  );
  const inSlot = taken.find(({ spot }) => spot === null);

  return (
    <div
      ref={box}
      role="group"
      aria-label="An instant camera"
      className={sceneClass}
    >
      <Inner ref={inner}>
        <Drawing>
          <defs>
            <linearGradient id="camera-paper" x2="0.4" y2="1">
              <stop stopColor="#faf7f0" />
              <stop offset="1" stopColor="#e7e1d4" />
            </linearGradient>
            <linearGradient id="camera-body" x2="0.35" y2="1">
              <stop stopColor="#f4eee1" />
              <stop offset="0.5" stopColor="#e4dbc8" />
              <stop offset="1" stopColor="#c9bea8" />
            </linearGradient>
            <linearGradient id="camera-low" x2="0.2" y2="1">
              <stop stopColor="#4b4c50" />
              <stop offset="1" stopColor="#2a2b2e" />
            </linearGradient>
            <linearGradient id="camera-ring" x2="1" y2="1">
              <stop stopColor="#707276" />
              <stop offset="0.4" stopColor="#38393c" />
              <stop offset="1" stopColor="#1a1a1c" />
            </linearGradient>
            <linearGradient id="camera-turn" x2="1" y2="1">
              <stop stopColor="#1a1a1c" />
              <stop offset="1" stopColor="#5c5e62" />
            </linearGradient>
            <radialGradient id="camera-glass" cx="0.4" cy="0.35" r="0.75">
              <stop stopColor="#3c5a72" />
              <stop offset="0.45" stopColor="#1a2736" />
              <stop offset="1" stopColor="#07090c" />
            </radialGradient>
            <linearGradient id="camera-button" x2="0" y2="1">
              <stop stopColor="#e2835d" />
              <stop offset="1" stopColor={paint.rust} />
            </linearGradient>
            <linearGradient id="camera-window" x2="1" y2="1">
              <stop stopColor="#fdfdfb" />
              <stop offset="0.5" stopColor="#c8cdd0" />
              <stop offset="1" stopColor="#eef0f0" />
            </linearGradient>
            <radialGradient id="camera-light">
              <stop stopColor="#fffaf0" />
              <stop offset="0.12" stopColor="#fffaf0" stopOpacity="0.85" />
              <stop offset="0.5" stopColor="#fff4dc" stopOpacity="0.24" />
              <stop offset="1" stopColor="#fff4dc" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="camera-shade">
              <stop stopColor="#000" stopOpacity="0.6" />
              <stop offset="1" stopColor="#000" stopOpacity="0" />
            </radialGradient>
            <clipPath id="camera-slot">
              <rect x="-80" y={SLOT} width="160" height="200" />
            </clipPath>
            <clipPath id="camera-iris">
              <circle r="17" />
            </clipPath>
          </defs>

          {taken.filter(({ spot }) => spot !== null).map(picture)}
          <g clipPath="url(#camera-slot)">{inSlot && picture(inSlot)}</g>

          <g ref={body}>
            <rect
              x="-86"
              y="-168"
              width="42"
              height="14"
              rx="6"
              fill="url(#camera-button)"
              className={cn(
                "transition-transform duration-75 ease-out",
                down && "translate-y-[4px]",
              )}
            />
            <rect
              x="34"
              y="-163"
              width="58"
              height="8"
              rx="3"
              fill="url(#camera-low)"
            />
            <path
              d={`M-122-134Q-120-158-96-158H96Q120-158 122-134L128 14Q128 ${SLOT} 110 ${SLOT}H-110Q-128 ${SLOT}-128 14Z`}
              fill="url(#camera-body)"
            />
            <path
              d="M-121.500-134Q-119.500-157.500-96-157.500H96Q119.500-157.500 121.500-134"
              fill="none"
              stroke="#fff"
              strokeOpacity="0.8"
            />
            {/* The lower half, where the photos come out. */}
            <path
              d={`M-126.200-14H126.200L128 14Q128 ${SLOT} 110 ${SLOT}H-110Q-128 ${SLOT}-128 14Z`}
              fill="url(#camera-low)"
            />
            <path d="M-126-13.500H126" stroke="#fff" strokeOpacity="0.16" />
            <rect
              x="-64"
              y={SLOT - 13}
              width="128"
              height="13"
              rx="3"
              fill="#0d0d0e"
            />
            <rect
              x="-60"
              y={SLOT - 9}
              width="120"
              height="4"
              rx="2"
              fill={steel.low}
            />
            <rect
              x="-60"
              y={SLOT - 8.5}
              width="120"
              height="1"
              fill={steel.bright}
              opacity="0.6"
            />

            {/* The flash, ribbed inside, and the window to look through. */}
            <rect
              x="-108"
              y="-142"
              width="58"
              height="32"
              rx="6"
              fill="#3a3a3c"
            />
            <rect
              x="-105"
              y="-139"
              width="52"
              height="26"
              rx="3.500"
              fill="url(#camera-window)"
            />
            {[...Array(12).keys()].map((i) => (
              <rect
                key={i}
                x={-103 + i * 4.2}
                y="-138"
                width="0.8"
                height="24"
                fill="#8a9094"
                opacity="0.45"
              />
            ))}
            <rect
              x="68"
              y="-142"
              width="38"
              height="28"
              rx="6"
              fill="#3a3a3c"
            />
            <rect
              x="71.500"
              y="-138.500"
              width="31"
              height="21"
              rx="3"
              fill="url(#camera-glass)"
            />
            <path d="M73-137H90L80-119H73Z" fill="#fff" opacity="0.16" />

            <circle
              cx="3"
              cy="-58"
              r="66"
              fill="url(#camera-shade)"
              opacity="0.7"
            />
            <g transform="translate(0 -66)">
              <circle r="55" fill="url(#camera-ring)" />
              <circle
                r="54.400"
                fill="none"
                stroke="#fff"
                strokeOpacity="0.2"
              />
              <circle r="46" fill="url(#camera-turn)" />
              <circle r="42" fill="#121213" />
              {[...Array(60).keys()].map((i) => (
                <rect
                  key={i}
                  x="-0.5"
                  y="-53"
                  width="1"
                  height={i % 5 ? 3 : 5}
                  fill="#d9d9db"
                  opacity={i % 5 ? 0.25 : 0.6}
                  transform={`rotate(${i * 6})`}
                />
              ))}
              <circle r="37" fill="url(#camera-turn)" />
              <circle r="33" fill="url(#camera-glass)" />
              <circle r="25" fill="none" stroke="#6b8296" strokeOpacity="0.3" />
              <g clipPath="url(#camera-iris)">
                <circle r="17" fill="#05070a" />
                {BLADES.map((i) => (
                  <g
                    key={i}
                    ref={(el) => {
                      blades.current[i] = el;
                    }}
                    transform={`rotate(${i * 60}) translate(0 -13)`}
                  >
                    <path
                      d="M-24-24H24V0H-24Z"
                      fill={i % 2 ? "#2a2c30" : "#33363a"}
                      stroke="#0c0d0f"
                      strokeWidth="0.6"
                    />
                  </g>
                ))}
              </g>
              <circle
                r="17"
                fill="none"
                stroke="#000"
                strokeOpacity="0.6"
                strokeWidth="1.500"
              />
              <path
                d="M-26-9A28 28 0 0 1-6-26.500Q-12-14-26-9Z"
                fill="#dcebf5"
                opacity="0.6"
              />
              <path
                d="M-19-2A20 20 0 0 1-15-12Q-16-6-19-2Z"
                fill="#dcebf5"
                opacity="0.4"
              />
              <ellipse
                cx="13"
                cy="15"
                rx="7"
                ry="3.600"
                transform="rotate(-45 13 15)"
                fill="#c08ad0"
                opacity="0.28"
              />
              <circle cx="8.500" cy="20" r="2" fill="#8fd0b8" opacity="0.4" />
            </g>
            <circle cx="87" cy="-92" r="7" fill="#a89d88" />
            <circle cx="87" cy="-92" r="5.800" fill="url(#camera-turn)" />
            <circle cx="-98" cy="-34" r="4" fill={paint.clay} />
          </g>
          <g ref={flash} opacity="0" style={{ mixBlendMode: "screen" }}>
            <circle cx="-79" cy="-126" r="260" fill="url(#camera-light)" />
          </g>
        </Drawing>
        <button
          type="button"
          data-sound="none"
          aria-label="Take a photo"
          className="pointer-events-auto absolute cursor-pointer rounded-3xl focus-visible:halo"
          style={{ left: -128, top: -170, width: 256, height: SLOT + 168 }}
          onPointerDown={(e) => {
            if (e.button) return;
            setDown(true);
            if (e.pointerType !== "touch") shoot();
          }}
          onPointerUp={(e) => {
            setDown(false);
            // A finger may be on its way down the page, which cancels it.
            if (down && e.pointerType === "touch") shoot();
          }}
          onPointerLeave={() => setDown(false)}
          onPointerCancel={() => setDown(false)}
          onClick={(e) => {
            if (e.detail === 0) shoot();
          }}
        />
        {inSlot && (
          <button
            type="button"
            data-sound="none"
            aria-label={`Take the photo out: ${photos[inSlot.picture].name}`}
            className="pointer-events-auto absolute cursor-pointer rounded-lg focus-visible:halo"
            style={{
              left: -50,
              top: SLOT + 4,
              width: 100,
              height: PHOTO.h - 12,
            }}
            onClick={() => {
              if (shot.current.age < OUT) return;
              setTaken(lay(taken));
              wake.current();
            }}
          />
        )}
      </Inner>
    </div>
  );
}
