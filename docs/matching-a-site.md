# Matching a site

[Tonette](../README.md) / Matching a site

Under **Match a site**, below the sound checker, paste a link and press **Match**. Tonette reads how that site looks and moves, and makes all 44 sounds to suit it. They play on this page, to hear what that is like.

<p align="center">
  <img src="images/match.png" alt="What Tonette finds in a site and what you hear. Button corners: square clicks, round hums. Movement time: quick is short, slow rings. Easing curve: a slow start fades in, a spring bends the pitch. Spacing: more space, more room. Page lightness: dark is deep, light is bright." width="960">
</p>

## What it reads

| In the site    | In the sound                             | If it isn't found |
| -------------- | ---------------------------------------- | ----------------- |
| Button corners | Click, brightness, depth and ring        | 16 px             |
| Movement time  | Decay                                    | 200 ms            |
| Easing curve   | Attack, and a bend in pitch for a spring | A quick ease out  |
| Spacing        | Room and room size                       | 16 px             |
| Page lightness | Pitch                                    | A dark page       |

The line under the field says what was found and what wasn't.

## What you can paste

- **A link** to any public page, such as `example.com`.
- **CSS**, from a stylesheet or your browser's inspector.
- **Design tokens**, as CSS variables or a theme file.

CSS and tokens are read in your browser and sent nowhere. A link is fetched by the server, as a browser wouldn't be allowed to read another site.

## How it finds the buttons

Tonette goes through the page's HTML, picks out the buttons, and works out what the CSS comes to for each one, as a browser would for a window 1440 px wide in light mode.

Some pages are drawn by scripts once they're open, so there are no buttons in the HTML to look at. For those it goes by what the CSS rules are called, which is less certain.

## Your edits are safe

A match replaces the set and takes off your linked changes. What you detached stays as it is, and a sound you linked again keeps its difference. If you only wanted to see what it does, press **Undo** beside it and everything is back as it was.

## Safety

The server opens addresses that strangers type, so it's careful about where it goes:

- It only connects to public addresses. That's checked as each connection is made, and again on every redirect.
- It only uses ports 80 and 443.
- It reads at most 8 MB for a page and its stylesheets, and gives up after 8 seconds.
- It never says why a page couldn't be read, as the reason could describe the network it runs on.

It only answers this site's own page, [ten times a minute](development.md#before-going-public) for each address.

---

Next: [The sound checker](sound-checker.md)
