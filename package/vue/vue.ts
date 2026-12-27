import {
  computed,
  defineComponent,
  getCurrentInstance,
  getCurrentScope,
  h,
  onBeforeUnmount,
  onMounted,
  onScopeDispose,
  onUpdated,
  shallowRef,
  watch,
  type PropType,
  type WritableComputedRef,
} from "vue";
import type { Changes, FilePreset, Hover } from "@/lib/studio/changes";
import {
  getVolume,
  isMuted,
  onSettings,
  setMuted,
  setVolume,
} from "../../runtime/sounds";
import { connect, css, LABELS, NAME } from "../core/settings";
import type { SettingsLabels, SoundSet, StartOptions } from "../types/vanilla";
import type { SoundSettingsProps, SoundsProps } from "../types/vue";
import { start } from "../core/vanilla";

export {
  animate,
  motion,
  motionCss,
  play,
  setMuted,
  setVolume,
  sounds,
} from "../core/vanilla";

/**
 * Put it in App.vue once. The app then sounds, and during development it has
 * the panel to change how.
 */
export const Sounds = defineComponent({
  name: "Sounds",
  props: {
    preset: Object as PropType<FilePreset>,
    sounds: Object as PropType<SoundSet>,
    changes: Object as PropType<Changes>,
    links: Boolean,
    typing: Boolean,
    // In this order, or `<Sounds hover />` would be an empty text.
    hover: [Boolean, Object] as PropType<Hover>,
  } satisfies Record<keyof SoundsProps, unknown>,
  setup(props) {
    let stop: (() => void) | undefined;
    // What's written in a template is a new object every time, so it goes by
    // what's in it. That also has everything in it looked at, however deep.
    const said = () => JSON.stringify(props);
    const begin = (options: string) => {
      stop?.();
      stop = start(JSON.parse(options) as StartOptions);
    };
    // Neither of these runs on a server.
    onMounted(() => {
      begin(said());
      watch(said, begin);
    });
    onBeforeUnmount(() => stop?.());
    return () => null;
  },
});

/**
 * Something this browser remembers, as a ref. Only the browser knows it, so
 * until the page is there it's what a server would say.
 */
function remembered<T>(
  first: T,
  read: () => T,
  write: (value: T) => void,
): WritableComputedRef<T> {
  const now = shallowRef(first);
  let off: (() => void) | undefined;
  let isOver = false;
  const follow = () => {
    if (isOver || typeof window === "undefined") return;
    const show = () => (now.value = read());
    show();
    off = onSettings(show);
  };
  if (getCurrentInstance()) onMounted(follow);
  else follow();
  // With what it's used in: a store lasts longer than what asked for it first.
  if (getCurrentScope())
    onScopeDispose(() => {
      isOver = true;
      off?.();
    });
  return computed({ get: () => now.value, set: write });
}

/** Whether the app is muted in this browser, for `v-model` as well. */
export const useMuted = (): WritableComputedRef<boolean> =>
  remembered(false, isMuted, setMuted);

/** How loud this browser wants the app, from 0 to 1, for `v-model` as well. */
export const useVolume = (): WritableComputedRef<number> =>
  remembered(1, getVolume, setVolume);

/**
 * A switch and a volume slider for the app's settings page, for the people who
 * use it. It remembers what they choose in their browser.
 */
export const SoundSettings = defineComponent({
  name: "SoundSettings",
  props: {
    /** What it says, in another language or other words. */
    labels: Object as PropType<SettingsLabels>,
  } satisfies Record<keyof SoundSettingsProps, unknown>,
  setup(props) {
    const root = shallowRef<HTMLElement>();
    let stop: (() => void) | undefined;
    const show = () => {
      stop?.();
      stop = root.value && connect(root.value);
    };
    onMounted(show);
    // Drawing it again puts the slider back where it began.
    onUpdated(show);
    onBeforeUnmount(() => stop?.());
    return () => {
      const { sounds, volume } = { ...LABELS, ...props.labels };
      return h("div", { ref: root, class: NAME }, [
        h("style", { innerHTML: css() }),
        h("label", [
          sounds,
          h("input", { type: "checkbox", role: "switch", checked: true }),
        ]),
        h("label", [
          volume,
          h("input", {
            type: "range",
            step: 5,
            value: 100,
            "data-sound": "none",
            "data-plays": "tap",
          }),
        ]),
      ]);
    };
  },
});
