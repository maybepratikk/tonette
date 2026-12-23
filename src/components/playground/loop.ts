"use client";

import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

const TURN = 2 * Math.PI;

/**
 * A number that moves like something on a spring. It can be sent somewhere
 * else at any moment and carries on from where it is, as fast as it was going.
 */
export class Spring {
  velocity = 0;
  target: number;

  constructor(
    public value: number,
    /** Seconds it takes to get there, about. */
    public response = 0.4,
    /** 1 stops dead, less swings past it. */
    public damping = 1,
  ) {
    this.target = value;
  }

  /** Whether it's still moving, after this many seconds. */
  step(seconds: number, near = 0.01) {
    const stiffness = (TURN / this.response) ** 2;
    const drag = (2 * this.damping * TURN) / this.response;
    // In small steps, so a slow frame can't throw it.
    const count = Math.max(1, Math.ceil(seconds / 0.004));
    const dt = seconds / count;
    for (let i = 0; i < count; i++) {
      this.velocity +=
        (stiffness * (this.target - this.value) - drag * this.velocity) * dt;
      this.value += this.velocity * dt;
    }
    const still =
      Math.abs(this.target - this.value) < near &&
      Math.abs(this.velocity) < near * 10;
    if (still) this.jump(this.target);
    return !still;
  }

  jump(to: number) {
    this.value = this.target = to;
    this.velocity = 0;
  }
}

export const isStill = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Runs `step` every frame for as long as it says there's something moving,
 * and only while `ref` is on screen. Returns what wakes it.
 */
export function useLoop(
  ref: RefObject<Element | null>,
  step: (seconds: number, now: number) => boolean,
) {
  const latest = useRef(step);
  useEffect(() => {
    latest.current = step;
  });
  const wake = useRef(() => {});

  // Stops before its elements are gone, not a moment after.
  useLayoutEffect(() => {
    let frame = 0;
    let before = 0;
    let seen = false;
    let asked = true;
    const run = (now: number) => {
      // The first frame, and one after a pause, count as an ordinary one.
      const seconds = before ? Math.min((now - before) / 1000, 0.05) : 1 / 60;
      before = now;
      asked = latest.current(seconds, now);
      if (asked && seen) frame = requestAnimationFrame(run);
      else frame = before = 0;
    };
    wake.current = () => {
      asked = true;
      if (seen && !frame) frame = requestAnimationFrame(run);
    };
    const observer = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      if (seen && asked) wake.current();
      if (!seen) {
        cancelAnimationFrame(frame);
        frame = before = 0;
      }
    });
    observer.observe(ref.current!);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      frame = 0;
      wake.current = () => {};
    };
  }, [ref]);

  return wake;
}
