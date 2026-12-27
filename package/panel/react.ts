import type * as Client from "react-dom/client";
import type * as Dom from "react-dom";
import type * as Jsx from "react/jsx-runtime";
import type * as React from "react";

// The panel's React. An app with its own lends that, and any other gets one
// that comes along. The build has the panel's files read it from here.

export interface Held {
  react: typeof React;
  jsx: typeof Jsx;
  dom: typeof Dom;
  client: typeof Client;
}

export const held = {} as Held;

/** Has to be done before the panel is loaded. */
export const lend = (from: Held) => void Object.assign(held, from);
