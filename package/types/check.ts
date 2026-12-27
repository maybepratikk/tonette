import type { Hover } from "@/lib/studio/changes";
import type { Options } from "./vanilla";

// The other files here are what people's editors show about the package, and
// become its .d.ts files. This holds them against the code, and names what's
// only in one of the two, or isn't the same in both. `pnpm build:package`
// checks it as well, with everything that goes into the package.

type Same<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
type Fits<A, B> = [A] extends [B] ? true : false;

/** What's only in one of them. */
type Alone<A, B> = Exclude<keyof A, keyof B> | Exclude<keyof B, keyof A>;
/** What isn't the same in both. */
type Different<A, B> =
  | Alone<A, B>
  | {
      [K in keyof A & keyof B]: Same<A[K], B[K]> extends true ? never : K;
    }[keyof A & keyof B];
/** What the code does less of than it says. Some of it does more. */
type Unfit<A, B> =
  | Alone<A, B>
  | {
      [K in keyof A & keyof B]: Fits<A[K], B[K]> extends true ? never : K;
    }[keyof A & keyof B];
type None<T extends never> = T;

/** A component as what it takes, as Vue says far more about the real one. */
type Taking<All> = {
  [K in keyof All]: All[K] extends new (...given: never[]) => {
    $props: infer Props;
  }
    ? { readonly [P in keyof Props]-?: Props[P] }
    : All[K];
};

export type Checks = [
  None<Different<typeof import("../core/vanilla"), typeof import("./vanilla")>>,
  None<Different<typeof import("../core/plain"), typeof import("./plain")>>,
  None<Different<typeof import("../react/index"), typeof import("./index")>>,
  None<
    Different<
      Taking<typeof import("../vue/vue")>,
      Taking<typeof import("./vue")>
    >
  >,
  None<Unfit<typeof import("../../helper/next"), typeof import("./next")>>,
  None<Unfit<typeof import("../../helper/vite"), typeof import("./vite")>>,
  None<Unfit<typeof import("../../helper/nuxt"), typeof import("./nuxt")>>,
  None<Same<Hover, NonNullable<Options["hover"]>> extends true ? never : Hover>,
];
