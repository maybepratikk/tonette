import { existsSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import type { Tag as Said } from "@/lib/studio/saving";
import { packageName } from "@/lib/site/site";
import { Broken, read, Unclear } from "./code";
import type { File, Project } from "./find";
import { startsInCode, tagsInCode } from "./jsx";
import type { Imported, Start, Tag } from "./markup";
import { startsInTemplate, tagsInTemplate } from "./vue";
import { codeFrom } from "./written";

// Finds the places in a project's markup: where Tonette starts, and the tag of
// an element on the page. This is all that has to know which kinds there are.

/** What a file calls something it imports from the package. */
function imported(
  { tree }: File,
  name: string,
  from: string[],
): Imported | undefined {
  for (const node of tree.body)
    if (node.type === "ImportDeclaration" && from.includes(node.source.value))
      for (const each of node.specifiers)
        if (
          each.type === "ImportSpecifier" &&
          (each.imported.type === "Identifier"
            ? each.imported.name
            : each.imported.value) === name
        )
          return { name: each.local.name, from: node.source.value };
}

const MODULES = [`${packageName}/vanilla`, `${packageName}/plain`];
const FOR_VUE = `${packageName}/vue`;

export function startsIn(project: Project): Start[] {
  const found: Start[] = [];
  for (const path of project.containing(packageName)) {
    let file: File;
    try {
      file = project.open(path);
    } catch (error) {
      // Something in it is beyond this, so it may be the one.
      if (/\b(Sounds|start)\b/.test(readFileSync(path, "utf8")))
        throw error instanceof Broken
          ? error
          : new Unclear("Can't read a file that may have it.");
      continue;
    }
    const element = imported(file, "Sounds", [packageName, FOR_VUE]);
    const call = imported(file, "start", MODULES);
    if (!element && !call) continue;
    if (element && path.endsWith(".vue"))
      found.push(...startsInTemplate(project, file, element));
    found.push(...startsInCode(project, file, element, call));
  }
  return found;
}

export const PLACE = /^(.+):(\d+)$/;

/** What reads the tags where the page says that one is. */
export const readerFor = ({ place }: Pick<Said, "place">) =>
  /\.vue:\d+$/.test(place) ? tagsInTemplate : tagsInCode;

/** The one tag that the page means. */
export function tagAt(
  project: Project,
  tagsOf: ReturnType<typeof readerFor>,
  at: Omit<Said, "tag">,
  name?: string,
): Tag {
  const [, path] = at.place.match(PLACE) ?? [];
  if (!path) throw new Unclear("No place.");
  const full = join(project.root, path);
  if (!existsSync(full)) throw new Unclear("No such file.");
  const file = project.open(full);
  const only = (file: File, isIt: (tag: Tag) => boolean) => {
    const found = tagsOf(project, file).filter(isIt);
    if (found.length !== 1) throw new Unclear("Not one tag there.");
    return found[0];
  };
  // A line only says something about the code it was in. That can be older, if
  // nothing but this has changed it since.
  const its = codeFrom(realpathSync(full), at, file.text);
  if (!its) throw new Unclear("The page has other code.");
  if (its.text === file.text) return only(file, (tag) => tag.isAt(at, name));
  const { text } = its;
  const was = { path: full, text, tree: read(full, text) };
  const now = its.now(only(was, (tag) => tag.isAt(at, name)).start);
  return only(file, ({ start }) => start === now);
}
