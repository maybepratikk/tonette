"use client";

import type { ComponentType } from "react";
import { Bag, Carousel, Reorder } from "@/components/home/examples/moving";
import { Accordion, Dialog, Menus } from "@/components/home/examples/opening";
import {
  Achievement,
  Failure,
  Form,
  Information,
  Success,
  Warning,
} from "@/components/home/examples/outcomes";
import {
  Calls,
  Connection,
  Messages,
  Notifications,
} from "@/components/home/examples/people";
import {
  Buttons,
  Camera,
  Hold,
  Likes,
  Quantity,
  Ratings,
  Sliders,
  Switches,
  Tabs,
} from "@/components/home/examples/pressing";
import {
  Countdown,
  Recording,
  Refresh,
  Upload,
} from "@/components/home/examples/waiting";
import {
  Checklists,
  Copying,
  Passcode,
  Typing,
  Undo,
} from "@/components/home/examples/writing";
import { IconSettingsSliderHor } from "@/components/icons";
import { exampleGroups, type ExampleId } from "@/lib/site/examples";
import { soundNames } from "@/lib/sound/about";
import type { SoundId } from "@/lib/sound/sounds";
import { openEditor, useStudio } from "@/lib/studio/store";
import { cn } from "@/lib/utils";

const DEMOS: Record<ExampleId, ComponentType> = {
  buttons: Buttons,
  switches: Switches,
  tabs: Tabs,
  sliders: Sliders,
  quantity: Quantity,
  likes: Likes,
  ratings: Ratings,
  hold: Hold,
  camera: Camera,
  typing: Typing,
  checklists: Checklists,
  passcode: Passcode,
  copying: Copying,
  undo: Undo,
  reorder: Reorder,
  carousel: Carousel,
  bag: Bag,
  menus: Menus,
  accordion: Accordion,
  dialog: Dialog,
  success: Success,
  failure: Failure,
  warning: Warning,
  information: Information,
  form: Form,
  achievement: Achievement,
  upload: Upload,
  countdown: Countdown,
  refresh: Refresh,
  recording: Recording,
  notifications: Notifications,
  messages: Messages,
  calls: Calls,
  connection: Connection,
};

/** On a phone the editor covers most of the page, so this goes above it. */
function clearOfSheet(example: Element) {
  if (window.matchMedia("(min-width: 56rem)").matches) return;
  const { top, bottom } = example.getBoundingClientRect();
  if (bottom > window.innerHeight * 0.33) window.scrollBy({ top: top - 16 });
}

/** Everyday parts of an interface, each with a sound to press and edit. */
export function Examples() {
  const { all, active } = useStudio();
  const open = (sound: SoundId) => !all && sound === active;
  return exampleGroups.map(({ id, title, examples }) => (
    <section
      key={id}
      id={id}
      aria-labelledby={`${id}-title`}
      className="flex flex-col gap-10"
    >
      <h2 id={`${id}-title`} className="-mb-6 border-b pb-3 text-title">
        {title}
      </h2>
      {examples.map(({ id, title, about, sounds }) => {
        const Demo = DEMOS[id];
        return (
          <section
            key={id}
            id={id}
            aria-labelledby={`${id}-title`}
            className="flex flex-col gap-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-1">
              <div className="flex-1 basis-56">
                <h3 id={`${id}-title`} className="text-sm/[1.5]">
                  {title}
                </h3>
                <p className="text-body text-pretty">{about}</p>
              </div>
              <div className="flex shrink-0 gap-3">
                {sounds.map((sound) => (
                  <button
                    key={sound}
                    type="button"
                    data-unpickable=""
                    aria-pressed={open(sound)}
                    aria-label={`Edit ${soundNames[sound]}`}
                    onClick={(e) => {
                      openEditor(sound);
                      clearOfSheet(e.currentTarget.closest("section")!);
                    }}
                    className={cn(
                      "relative flex items-center gap-1.5 rounded-md text-[13px]/[21px] transition-colors duration-150 ease-out before:absolute before:-inset-x-1.5 before:-inset-y-2.5 hover:text-foreground",
                      open(sound) ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    <IconSettingsSliderHor size={18} />
                    {soundNames[sound]}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex min-h-36 items-center justify-center rounded-3xl bg-card p-6">
              <Demo />
            </div>
          </section>
        );
      })}
    </section>
  ));
}
