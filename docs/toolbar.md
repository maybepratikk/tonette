# The toolbar

[Tonette](../README.md) / The toolbar

The toolbar is part of the `tonette` package, for React and Next.js apps. Add one line and your whole app has sounds, with a panel on localhost to adjust them while you use the app itself.

<p align="center">
  <img src="images/toolbar.png" alt="A settings page with three switches. The Tonette panel floats at the bottom right, showing the Toggle sound that was just played." width="960">
</p>

## Set it up

The quickest way is the site's **Copy prompt**, which also brings the sounds you designed there. By hand, install the package. It needs React 18 or later.

```bash
npm install tonette
```

To try a version that isn't published, build it and [install the file](development.md#try-it-in-an-app).

Add it to your layout once:

```tsx
import { Sounds } from "tonette";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        {children}
        <Sounds />
      </body>
    </html>
  );
}
```

Press something in your app and the panel shows the sound it made, ready to change.

## Move it

It starts at the bottom right. Drag the closed button anywhere, or the open panel by its header. It stays where you leave it, also after a reload, and opens towards the middle of the window. If the window gets smaller, it moves over to stay on screen.

To put it back, double-click an empty part of the open panel's header, like the strip above the buttons.

## What sounds by itself

It goes by what an element is, not by which library made it.

| When you                           | It plays                       |
| ---------------------------------- | ------------------------------ |
| Press a button or a menu item      | Tap                            |
| Turn a switch on or off            | Toggle, lower for off          |
| Tick a checkbox                    | Check, lower when it's cleared |
| Choose a radio, tab or option      | Select                         |
| Open or close a menu or a popover  | Open, lower as it closes       |
| Open or close a dialog or a drawer | Dialog, lower as it closes     |
| Open or close an accordion         | Expand, lower as it closes     |
| Move a slider                      | Tick, higher towards the end   |

One action plays one sound. A button that opens a dialog plays Dialog, not Tap and then Dialog.

Links and typing are silent unless you ask for them:

```tsx
<Sounds links typing />
```

## Change one thing in your app

Press **Select** in the panel, then click something in your app: a tile, a switch, a card. Your app doesn't notice the click. Press Escape to stop.

<p align="center">
  <img src="images/select.png" alt="The same settings page after picking a switch. All three switches have an outline, and the panel says: Switch, 3 on this page." width="960">
</p>

Everything your change applies to gets an outline, and the panel says how many there are on the page. Then choose which ones you mean:

| Choice           | What changes                                                          |
| ---------------- | --------------------------------------------------------------------- |
| **Every switch** | The sound that all switches play. The same goes for buttons and so on |
| **Every Tile**   | Only that component, wherever it's used, also when it appears later   |
| **All like it**  | The same, for elements that aren't a component of their own           |
| **This one**     | Only the element you clicked                                          |

For all but the first, **Plays** gives them another sound, or none. Their settings start from the sound they play. What you change on them stays on them, and they still move along when you change the whole set. As with any sound, press the link beside a setting to keep it out of that.

It works on things that make no sound yet, too, like a `div` with a click handler.

## Give an element its sound in code

A `data-sound` attribute says what an element plays. It needs no handler, and it works in server components:

```tsx
<button data-sound="select">Monthly</button>
<button data-sound="none">Quiet</button>
<button data-sound="tile">Photos</button>
```

The name is one of the package's sounds, `none` for silence, or a name of your own that you add to `sounds`:

```tsx
import type { SoundSet } from "tonette";

export const sounds = {
  tile: { pitch: 520, decay: 90 },
} satisfies SoundSet;
```

Put it on the element itself, or pass it through your component to it. A name that doesn't exist is ignored, and the element keeps its usual sound.

## Play your own

Some things can't be seen from outside, like whether a save worked. Play those yourself:

```tsx
"use client";

import { play } from "tonette";

export function SaveButton({ save }: { save: () => Promise<boolean> }) {
  return (
    <button onClick={async () => play((await save()) ? "success" : "failure")}>
      Save
    </button>
  );
}
```

It takes a few [options](using-the-sounds.md#options), like playing lower or quieter.

## Keep your changes

What you change in the panel stays in your browser until it's in your code. Press **Copy prompt** and paste the result to your coding agent. It has everything the agent needs:

- the sounds you changed, with their exact values, and those your code already has
- each element you picked: its component, file and line, and how to recognise it
- where all of it goes, what to leave alone and how to check it

It never includes what's typed in a field. Read it before you send it, as it does quote short labels from the page.

Once the code has all your changes, the panel starts from the code and **Copy prompt** is greyed out. Undo in the panel still brings back what your browser had.

To do it by hand, take the code from the prompt, put it in a file and pass it in:

```tsx
import { Sounds } from "tonette";
import { sounds } from "./sounds";

export function AppSounds() {
  return <Sounds sounds={sounds} />;
}
```

## Let people mute it

`setMuted` is remembered in that browser, and `useMuted` reads it:

```tsx
"use client";

import { useMuted } from "tonette";

export function MuteButton() {
  const [muted, setMuted] = useMuted();
  return (
    <button onClick={() => setMuted(!muted)}>
      {muted ? "Turn sounds on" : "Turn sounds off"}
    </button>
  );
}
```

## In production

The sounds stay, and the panel goes. It's loaded behind a check of `process.env.NODE_ENV`, so your app's own build leaves it out. What remains adds about 9 KB zipped.

## Known limits

- A `div` that only has a click handler is silent until you give it a sound. Make it a `button` if you can, so it works with a keyboard too.
- **Select** knows your components from what React says during development. Where it can't tell, it goes by attributes, then by how things look alike, so check the outlines before you change anything.
- An element you picked with **This one** is found again by its page and its text. If either changes, pick it again.
- A dialog that takes a while to open may play Tap first.
- The first sound after a page loads can be a little late.
- While a native `<dialog>` is open as a modal, the browser blocks the panel, so nothing in it can be picked. Pressing the panel closes a native popover, as any press outside it does.
- Two projects that use the same localhost port share the changes saved in the browser, and where the panel is.

---

Next: [Architecture](architecture.md)
