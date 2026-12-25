// Code that changed while the page was open says where an element was made as a
// line of a version that can be gone. What does last is the component's own
// code, so this finds which call in there made it.

/** Where something was made, both from 1, and its tag if it's an element. */
export interface Call {
  line: number;
  column: number;
  tag?: string;
}

/**
 * The line of a call in a component's code, from 0. The lines given are of the
 * whole file, and nothing says where in it the component began. But all it
 * made has to be a call in there, and mostly that's so in one way only.
 */
export function lineIn(code: string, call: Call, others: Call[]) {
  const lines = code.split("\n");
  // Nothing says what was before the first line.
  const isAt = (line: number, { column, tag }: Call) =>
    line > 0 &&
    /\bjsx(s|DEV)?["'\])]*$/.test(lines[line]?.slice(0, column - 1) ?? "") &&
    lines[line].startsWith(tag === undefined ? "(" : `("${tag}"`, column - 1);
  const found = lines.flatMap((_, line) => {
    const fits = (one: Call) => isAt(line + one.line - call.line, one);
    return fits(call) && others.every(fits) ? [line] : [];
  });
  return found.length === 1 ? found[0] : undefined;
}
