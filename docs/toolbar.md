# The toolbar

[Tonette](../README.md) / The toolbar

The toolbar is a second package, for React and Next.js apps. Add one line and your whole app has sounds, with a panel on localhost to adjust them while you use the app itself.

> [!NOTE]
> This is a test. It isn't published, and its options may change.

<p align="center">
  <img src="images/toolbar.png" alt="A settings page with three switches. The Tonette panel floats at the bottom right, showing the Toggle sound that was just played." width="960">
</p>

## Set it up

Build the package from this repository:

```bash
pnpm toolbar
```

Then install the file it makes in your app. It needs React 18 or later.

```bash
npm install /path/to/tonette/toolbar/tonette-toolbar-0.0.1.tgz
```

Add it to your layout once:

```tsx
import { Sounds } from "tonette-toolbar";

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

## Play your own

Some things can't be seen from outside, like whether a save worked. Play those yourself:

```tsx
"use client";

import { play } from "tonette-toolbar";

export function SaveButton({ save }: { save: () => Promise<boolean> }) {
  return (
    <button onClick={async () => play((await save()) ? "success" : "failure")}>
      Save
    </button>
  );
}
```

It takes the same [options](using-the-sounds.md#options) as the package from the site.

## Keep your changes

What you change in the panel stays in your browser until you put it in your code. Press **Copy as code** and paste the result into a file, then pass it in:

```tsx
import { Sounds } from "tonette-toolbar";
import { sounds } from "./sounds";

export function AppSounds() {
  return <Sounds sounds={sounds} />;
}
```

## Let people mute it

`setMuted` is remembered in that browser, and `useMuted` reads it:

```tsx
"use client";

import { useMuted } from "tonette-toolbar";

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

The sounds stay, and the panel goes. It's loaded behind a check of `process.env.NODE_ENV`, so your app's own build leaves it out. What remains adds 6 to 10 KB zipped.

## Known limits

- A `div` that only has a click handler is silent. Make it a `button`, or call `play`.
- A dialog that takes a while to open may play Tap first.
- The first sound after a page loads can be a little late.
- Two projects that use the same localhost port share the changes saved in the browser.

---

Next: [Architecture](architecture.md)
