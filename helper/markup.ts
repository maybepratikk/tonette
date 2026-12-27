import type { Mark, Tag as Said } from "@/lib/studio/saving";
import {
  read,
  styleOf,
  within,
  type Edit,
  type Node,
  type Style,
} from "./code";
import type { File } from "./find";

// A place in someone's markup, whatever that's written in. `jsx.ts` and `vue.ts`
// know how to read each and where to put something. Whether it's certain enough
// to be written is up to who asks. Both throw `Unclear` for what can't be told.

export interface Span {
  start: number;
  end: number;
}

interface Place {
  file: File;
  /** Reads the markup in another text of the file, and throws if it can't. */
  check?: (text: string) => unknown;
}

/** Something to give it: a name alone where that's enough, or with a value. */
export type Added = [name: string, value: string];

/** What a file calls something of the package's, and which part has it. */
export interface Imported {
  name: string;
  from: string;
}

/** Where Tonette starts: `<Sounds />`, or `start()` without React or Vue. */
export interface Start extends Place {
  /** What it's imported from. */
  from: string;
  /** The object that it's given by a name, wherever that's written. */
  object(name: string): WrittenObject | undefined;
  /** What it's given by a name, with the code if it's more than the name. */
  find(name: string): (Span & { code?: Node }) | undefined;
  put(added: Added[]): Edit;
  /** How one of them is written there. */
  say(added: Added): string;
  /** How code is written there, or in the place of this. */
  styleAt(code?: Node): Style;
  /** What to call something imported: this, or the other if that's taken. */
  nameFor(name: string, other: string): string;
}

/** An object in someone's code. */
export interface WrittenObject extends Place {
  node: Node;
  style: Style;
  /** Whether that's in a tag's quotes, which have no room for comments. */
  isInTag: boolean;
  /** The same object in another text of the file, if that has it. */
  again(text: string): Node | undefined;
}

/** The tag that an element on the page is from. */
export interface Tag extends Place {
  start: number;
  /** Whether the page means this one, by what it can tell of its place. */
  isAt(at: Omit<Said, "tag">, name?: string): boolean;
  /** The words on it, if all of them are written right there. */
  words(): string | undefined;
  /** Whether it can be there more than once, as one of a list. */
  isRepeated(): boolean;
  /** Whether it's in the component that made the element. */
  isWithin(component: string | undefined): boolean;
  /** Whether it's that element, and not something that may have it inside. */
  isElement(name: string, attributes: Mark["attributes"]): boolean;
  /** Whether it alone has what's put on its component by these names. */
  isHandedOn(names: string[]): boolean;
  /** What's written out on it, by the names that the page has for that. */
  written(): Added[];
  /** What it has by a name, with the text unless it's worked out. */
  find(
    name: string,
    attributes: Mark["attributes"],
  ): (Span & { text?: Span & { value: string } }) | undefined;
  put(said: string[]): Edit;
}

// ---- What's the same in all of them ----

const squeezed = (text: string) => text.replace(/\s+/g, " ").trim();

/** The words of all its parts. One that isn't known leaves none of it known. */
export const wordsFrom = (parts: (string | undefined)[]) =>
  parts.includes(undefined) ? undefined : squeezed(parts.join(" "));

export const isSaid = (words: string, text: string) => words === squeezed(text);

const SAME = /^(id|type|role|title|name|href|alt|placeholder|(aria|data)-.+)$/;

/** Whether an element on the page can be from a tag, by what's written on it. */
export const fits = (tag: Tag, attributes: Mark["attributes"]) =>
  tag.written().every(([name, value]) => {
    if (name === "class") {
      const has = (attributes.class ?? "").split(/\s+/);
      return value.split(/\s+/).every((one) => !one || has.includes(one));
    }
    return (
      name === "data-sound" ||
      name === "data-hover-sound" ||
      !SAME.test(name) ||
      attributes[name] === value
    );
  });

/** Puts something in at a place, each on a line of its own if what's next is. */
export function putBefore(
  { text }: File,
  at: number,
  next: number | undefined,
  said: string[],
): Edit {
  const all = next === undefined ? "" : text.slice(at, next);
  const gap = /^\s*\n\s*$/.test(all) ? all : " ";
  return { start: at, end: at, text: said.map((each) => gap + each).join("") };
}

/** Takes something out, with the space before it. */
export function takeOut({ text }: File, { start, end }: Span): Edit {
  const [gap] = text.slice(0, start).match(/\s*$/)!;
  return { start: start - gap.length, end, text: "" };
}

/** An object that's in code, and not in the markup. */
export const inCode = ({
  file,
  node,
}: {
  file: File;
  node: Node;
}): WrittenObject => ({
  file,
  node,
  style: styleOf(file.text),
  isInTag: false,
  again(text) {
    let made;
    try {
      made = read(file.path, text);
    } catch {
      return undefined;
    }
    return [...within(made as unknown as Node)].find(
      (each) =>
        each.node.start === node.start && each.node.type === "ObjectExpression",
    )?.node;
  },
});
