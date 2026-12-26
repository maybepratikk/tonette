# React and Next.js

Needs React 18 or later. Everything comes from `tonette`.

## Where `<Sounds />` goes

| The app               | The file                                  | Where in it                         |
| --------------------- | ----------------------------------------- | ----------------------------------- |
| Next.js, App Router   | `app/layout.tsx`, or `src/app/layout.tsx` | Inside `<body>`, after `{children}` |
| Next.js, Pages Router | `pages/_app.tsx`                          | After `<Component />`               |
| React with Vite       | `src/App.tsx`                             | After everything else               |
| Anything else         | The top component, around every page      | After everything else               |

It draws nothing, so the layout stays as it is.

```tsx
import { Sounds } from "tonette";

<body>
  {children}
  <Sounds />
</body>;
```

The layout stays a server component: don't add `"use client"` for this. With several root layouts, each one needs it.

## The helper

Next.js, around the config that's there. If it's wrapped already, go around all of it:

```ts
// next.config.ts
import { withTonette } from "tonette/next";

export default withTonette(nextConfig);
```

Vite:

```ts
// vite.config.ts
import { tonette } from "tonette/vite";

export default defineConfig({ plugins: [react(), tonette()] });
```

With another bundler, leave the helper out. The panel then has **Copy prompt** in place of Save.

## In the code

```tsx
import { play } from "tonette";

async function onSave() {
  play((await save()) ? "success" : "failure");
}

<button data-plays="success failure" onClick={onSave}>
  Save
</button>;
```

- `data-sound` works in server components, as it's only an attribute. `play`, `useMuted` and `useVolume` belong in client components.
- In a server component, take `sounds` and `motionCss` from `tonette/vanilla`.
- A component of the app's own has to hand `data-sound` on to the element people press.
- Keep a `changes` object outside the component, so it isn't a new one on every render.
- `<SoundSettings />` is a switch and a volume slider for the settings page.
