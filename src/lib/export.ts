import type { Sound } from "./engine";
import engine from "./engine.ts?source";
import motion from "./motion.ts?source";
import type { SoundId } from "./sounds";
import { soundsCode } from "./sounds-code";

/** One TypeScript file: the sounds, then what plays them and moves with them. */
export function fileCode(sounds: Record<string, Sound>) {
  return `${soundsCode(sounds)} satisfies Record<string, Partial<Sound>>;\n\n${engine.ts}\n${motion.ts.replace(/^import .*\n+/m, "")}`;
}

/**
 * Pasted into any site's console: each kind of control plays its own sound,
 * the first match below.
 */
export function consoleCode(sounds: Record<SoundId, Sound>) {
  return `(() => {
${soundsCode(sounds).replace("export ", "")};

const kinds = [
  ["[role=switch]", "toggle"],
  ["input[type=checkbox], [role=checkbox]", "check"],
  ["input[type=radio], select, [role=radio], [role=tab], [role=option]", "select"],
  ["summary, [aria-haspopup], [aria-expanded]", "open"],
  ["a, button, input[type=button], input[type=submit], [role=button], [role^=menuitem]", "tap"],
];
const any = kinds.map(([selector]) => selector).join(", ");

${engine.js.replace(/^export /gm, "")}
document.addEventListener(
  "click",
  (event) => {
    const control = event.target.closest(any);
    const kind = control && kinds.find(([selector]) => control.matches(selector));
    if (kind) play(sounds[kind[1]]);
  },
  true,
);
document.addEventListener(
  "input",
  ({ target }) => {
    if (target.matches("input[type=range]")) play(sounds.tick);
    else if (!target.matches("select, input[type=checkbox], input[type=radio]")) play(sounds.type);
  },
  true,
);
})();
`;
}
