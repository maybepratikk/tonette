// What every framework is asked during development: where an element was made.
// Each has a file here that answers for it, in the list in `origin.ts`.

/** Where an element is written, and what there is to say for it. */
export interface Spot {
  /** As the browser sees that file: address:line:column. */
  site?: string;
  tag?: string;
  /** Whether it's where that is in the code the page runs now. */
  isLatest: boolean;
  /** Which code that's a place in, by `idOf`, where it's said with it. */
  version?: string;
  /** The code of the component it's in, and where that made what there is. */
  code?: () => Running | undefined;
}
export interface Running {
  text: string;
  made: { site: string; tag?: string }[];
}

export interface Origin {
  /** The app's component that is this element, like Tile. */
  component?: string;
  /** Where that one's own JSX is. */
  inside?: string;
  insideAt?: Spot;
  /** The component it's used in. */
  owner?: string;
  /** Where it's used. */
  site?: string;
  siteAt?: Spot;
  /** Only the file it's used in, where nothing says the line. */
  file?: string;
}

/** What the panel asks of a framework. Undefined is that it isn't one of its. */
export interface Framework {
  /** Which component an element is, and where it's written. */
  originOf: (element: Element) => Origin | undefined;
  /** What an element is given, with the functions on it. */
  propsOf?: (element: Element) => Record<string, unknown> | null | undefined;
  /** Whether it's this component, where that's quicker to tell than all of it. */
  isComponent?: (element: Element, component: string) => boolean | undefined;
}

export const isLibrary = (site: string | undefined) =>
  !!site && /node_modules|_next_dist|\/\.vite\/deps\//.test(site);

export const isComponentName = (name: string | undefined) =>
  !!name && /^[A-Z][\w$]*$/.test(name);
/** App, for src/App.vue. */
export const nameOfFile = (file: string | undefined) =>
  file?.match(/([^/\\]+)\.\w+$/)?.[1];
