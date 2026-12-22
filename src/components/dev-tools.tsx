"use client";

import dynamic from "next/dynamic";

/**
 * Agentation, for leaving comments on the page during development. Production
 * builds replace this with an empty component, so it never reaches the live
 * site.
 */
export const DevTools =
  process.env.NODE_ENV === "development"
    ? dynamic(
        async () => {
          // Its usual corner is where the panel floats, so it starts bottom
          // left. It pulls this into view, and remembers where it's dragged.
          localStorage["feedback-toolbar-position"] ??= JSON.stringify({
            x: -9999,
            y: 9999,
          });
          // Picking a slider to comment on shouldn't move it. Agentation holds
          // back clicks, but the panel's sliders answer to the press. Its own
          // interface is in a shadow root, and stays usable.
          window.addEventListener(
            "pointerdown",
            (e) => {
              const picking = document.getElementById("agentation-cursor");
              if (picking && !(e.target as Element).shadowRoot)
                e.stopPropagation();
            },
            true,
          );
          return (await import("agentation")).Agentation;
        },
        { ssr: false },
      )
    : () => null;
