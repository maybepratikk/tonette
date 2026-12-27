import { isAbsolute, relative, resolve, sep } from "node:path";
import type { CompilerOptions, SFCTemplateBlock } from "vue/compiler-sfc";
import { AT, AT_KEY, idOf, markOf, ROOT_KEY } from "@/lib/studio/saving";

// Has Vue say where each element of a template is written, during development.
// It only says the file by itself, and Save has to know which of several
// buttons it is. This goes in Vue's own compiler, in Vite and in Nuxt.

// What's used of the compiler here, by the numbers it has for these.
const ROOT = 0;
const ELEMENT = 1;
const TEXT = 2;
const COMMENT = 3;
const SIMPLE = 4;
const ATTRIBUTE = 6;
const VNODE = 13;
const OBJECT = 15;
const PROPERTY = 16;
/** A plain element, and a component. The others are slots and templates. */
const PLAIN = 0;
const COMPONENT = 1;

type Transform = NonNullable<CompilerOptions["nodeTransforms"]>[number];
type Root = NonNullable<SFCTemplateBlock["ast"]>;
type Component = Extract<Root["children"][number], { tagType: 1 }>;
type Props = Extract<Component["codegenNode"], { tag: unknown }>["props"];
type Loc = Root["loc"];

interface VueOptions {
  template?: { compilerOptions?: CompilerOptions };
}
export interface Config {
  mode?: string;
  plugins: readonly { name: string; api?: { options?: VueOptions } }[];
}

/** The file as the project knows it, or nothing if it isn't one of its own. */
function inProject(root: string, filename = "") {
  if (!/\.vue$/.test(filename)) return undefined;
  const path = relative(root, resolve(root, filename));
  const parts = path.split(sep);
  return !path ||
    isAbsolute(path) ||
    parts[0] === ".." ||
    parts.includes("node_modules")
    ? undefined
    : parts.join("/");
}

/** Whether a template's places are ones in the .vue file, with all of it there. */
function isWhole({ source, children }: Root) {
  const [first] = children;
  // From another language or another file, it starts at the start.
  return (
    !!source &&
    !!first &&
    /<template\b/.test(source.slice(0, first.loc.start.offset))
  );
}

const OURS = Symbol.for("tonette-lines");

/** The step for the compiler. One for each project, as it goes by its folder. */
export function linesOf(root: string): Transform {
  // Which file it's in, until the next one. For a server, parts of a template
  // are gone through once more, with a root of their own that says nothing.
  let now: { filename?: string; file: string; code: string } | undefined;
  const all = new Set<Component>();

  const transform: Transform = (node, context) => {
    if (node.type === ROOT) {
      if (node.source) {
        all.clear();
        const file = inProject(root, context.filename);
        now =
          file && isWhole(node)
            ? { filename: context.filename, file, code: idOf(node.source) }
            : undefined;
      }
      // The props of a component are only there once all of it has been read.
      return () => {
        if (!now || context.ssr || context.inSSR) return;
        const { file, code } = now;
        const [first, second] = node.children.filter(
          ({ type }) => type !== COMMENT,
        );
        for (const one of all) {
          const { codegenNode: made, loc } = one;
          const names =
            one === first && !second ? [AT_KEY, ROOT_KEY] : [AT_KEY];
          if (made?.type === VNODE)
            made.props = withKeys(made.props, loc, names);
        }
        all.clear();
        function withKeys(props: Props, loc: Loc, names: string[]): Props {
          // Put together as it's drawn, so there's no place for it.
          if (props && props.type !== OBJECT) return props;
          const keys = names.map((name) => ({
            type: PROPERTY,
            loc,
            key: {
              type: SIMPLE,
              loc,
              isStatic: false,
              constType: 3,
              content: `Symbol.for(${JSON.stringify(name)})`,
            },
            value: {
              type: SIMPLE,
              loc,
              isStatic: true,
              constType: 3,
              content: markOf(file, loc.start, code),
            },
          }));
          return {
            type: OBJECT,
            loc,
            ...props,
            properties: [...(props?.properties ?? []), ...keys],
          };
        }
      };
    }
    if (node.type !== ELEMENT || !now || now.filename !== context.filename)
      return;
    if (node.tagType === COMPONENT) all.add(node);
    if (node.tagType !== PLAIN || node.props.some(({ name }) => name === AT))
      return;
    const { loc } = node;
    const content = markOf(now.file, loc.start, now.code);
    node.props.push({
      type: ATTRIBUTE,
      name: AT,
      loc,
      nameLoc: loc,
      value: { type: TEXT, content, loc },
    });
  };
  return Object.assign(transform, { [OURS]: true });
}

/** Adds it to what Vue's plugin for Vite was given, whatever that is. */
export function addLines(config: Config, root: string) {
  // Snapshots in someone's tests would have it too.
  if (config.mode === "test" || process.env.VITEST) return;
  for (const { name, api } of config.plugins) {
    if (name !== "vite:vue" || !api?.options) continue;
    const { options } = api;
    const { template } = options;
    const given = template?.compilerOptions?.nodeTransforms ?? [];
    if (given.some((one) => Object.hasOwn(one, OURS))) continue;
    api.options = {
      ...options,
      template: {
        ...template,
        compilerOptions: {
          ...template?.compilerOptions,
          nodeTransforms: [...given, linesOf(root)],
        },
      },
    };
  }
}
