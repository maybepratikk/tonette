import * as react from "react";
import * as jsx from "react/jsx-runtime";
import * as dom from "react-dom";
import * as client from "react-dom/client";
import { lend } from "./react";

/** The panel, with a React that comes along. */
export function panel() {
  lend({ react, jsx, dom, client });
  return import("../../toolbar/panel");
}
