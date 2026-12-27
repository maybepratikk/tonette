// Makes a recording for the tests of what a framework says about a page during
// development. Paste it in the console of an app that runs, then
// `copy(record({ made: "Vue 3.5.48" }))`, and keep that as a .jsonl file here.
// The page should be small, as all of it goes in.

/** What the panel reads of each. Everything else on them is left out. */
const KEPT =
  /^(tag|key|type|name|displayName|render|return|child|index|alternate|stateNode|current|memoizedProps|children|sibling|owner|_debugOwner|_debugInfo|_debugStack|debugStack|stack|_debugSource|fileName|lineNumber|props|_payload|status|value|onClick|onSubmit|className|ctx|vnode|subTree|component|suspense|activeBranch|el|parent|__name|__file|__hmrId|loc|file|line|column|componentTag)$/;
const ON_ELEMENTS =
  /^(__reactFiber\$|__reactProps\$|__vueParentComponent$|__vnode$|__svelte_meta$)/;
/** Of a stack: what it says, and the two places the panel goes by. */
const LINES = 3;

/** One line for each thing, which say by number where the others are. */
export function record(about, body = document.body) {
  const numbers = new Map();
  const lines = [];
  const put = (value) => {
    if (typeof value === "symbol") return { symbol: value.description };
    if (value === undefined || value === null || typeof value === "bigint")
      return null;
    if (typeof value !== "object" && typeof value !== "function") return value;
    if (!numbers.has(value)) {
      const number = lines.push("") - 1;
      numbers.set(value, number);
      lines[number] = JSON.stringify(sayAll(value));
    }
    return { at: numbers.get(value) };
  };
  const some = (value, keys) =>
    Object.fromEntries(
      keys.flatMap((key) => {
        const its = value[key];
        return its === undefined ? [] : [[key, put(its)]];
      }),
    );
  function sayAll(value) {
    const isElement = typeof value === "object" && value.nodeType === 1;
    // Anything else on the page, like its text, or the page itself.
    if (value.nodeType && !isElement) return { is: {} };
    const keys = Reflect.ownKeys(value);
    if (isElement)
      return {
        element: value.localName,
        attributes: Object.fromEntries(
          [...value.attributes].map(({ name, value }) => [name, value]),
        ),
        has: [...value.childNodes].flatMap((child) =>
          child.nodeType === 1
            ? [put(child)]
            : child.nodeType === 3
              ? [child.data]
              : [],
        ),
        is: some(
          value,
          keys.filter((key) => ON_ELEMENTS.test(String(key))),
        ),
      };
    if (Array.isArray(value)) return { list: value.map(put) };
    if (value instanceof Error)
      return {
        is: { stack: value.stack.split("\n").slice(0, LINES).join("\n") },
      };
    const kept = keys.filter((key) => KEPT.test(String(key)));
    const marks = keys.filter((key) => typeof key === "symbol");
    const is = {
      ...some(value, kept),
      ...(marks.length && {
        symbols: Object.fromEntries(
          marks.map((key) => [key.description, put(value[key])]),
        ),
      }),
    };
    return typeof value === "function"
      ? { code: String(value), name: value.name, is }
      : { is };
  }
  put(body);
  return [JSON.stringify(about), ...lines, ""].join("\n");
}
