# Privacy

[Tonette](../README.md) / Privacy

What's stored, what's sent, and how to clear it. In short: a live app sends nothing, and the website counts what's used but never what you type.

- [The package](#the-package)
- [The website](#the-website)
- [Clear it](#clear-it)
- [Reporting a problem](#reporting-a-problem)

## The package

**A live app sends nothing anywhere.** There are no accounts and no analytics. The people who use your app only hear it. With [a preset from the library](using-the-sounds.md#a-preset-from-the-library), their browser gets its sounds from your app, not from us.

What it keeps, in the browser's `localStorage`:

| Entry               | What it holds                                                     | Where                  |
| ------------------- | ----------------------------------------------------------------- | ---------------------- |
| `tonette-muted`     | That someone muted the app. It's only there while muted           | Live, and on localhost |
| `tonette-volume`    | How loud someone wants it. It's only there while it's turned down | Live, and on localhost |
| `ui-sounds`         | What you changed in the panel                                     | On localhost           |
| `ui-sounds-history` | Your last 100 steps, for undo                                     | On localhost           |
| `tonette-code`      | The sounds your code had last time, to tell when it changed       | On localhost           |
| `tonette-place`     | Where you dragged the panel                                       | On localhost           |
| `tonette-heard`     | Which buttons played which sounds, with their labels              | On localhost           |
| `tonette-used`      | Which sounds your app uses, and when each was last seen           | On localhost           |
| `tonette-fine`      | Which buttons are right with a Tap, with their labels             | On localhost           |
| `tonette-update`    | When npm was last asked, the version it gave, and one you've seen | On localhost           |

So for the people who use your app there are two entries at most, and only if they mute it or turn it down.

**While you build,** the panel looks up which file a component is in, so that **Copy prompt** can name it. It asks your own development server for that.

**When you open your app, come back to it or open the panel,** the panel asks npm which version of Tonette is the newest, on localhost only. That's once a minute at most, and every ten minutes on a page you stay on. Versions 0.1.2 to 0.1.4 ask once a day. npm sees your IP address, your browser and the address your app runs at, like `http://localhost:3000`, as it does with any request from a page. It isn't told which page you're on, and we don't see it at all. If you'd rather not, block `registry.npmjs.org` for localhost. Everything else still works.

**When you point at a preset of the library in the panel, or choose it,** from version 0.1.6, the panel gets its sounds from tonette.maybepratik.com, on localhost only. Our host sees your IP address, your browser, which files were asked for and the address your app runs at, like `http://localhost:3000`, as with any request from a page. It isn't told which page you're on. Opening the list asks nobody, and neither do the nine presets under Basics. Once the preset is in your app, its sounds are too, and the people who use your app never ask us for anything.

**When you run `npx tonette@latest add`,** from version 0.1.6, it gets the preset's list and its MP3s from tonette.maybepratik.com. Our host sees your IP address and which files were asked for, as with any request. The command says nothing about your app or your code. **Save** gets them the same way, if you chose one in the panel. If the package isn't installed yet, it has your package manager get it from npm.

**When you press Update,** the panel asks the [helper](toolbar.md#update-it) in your own development server, if you added it. That runs your package manager, which gets the new version from npm. Until the page has loaded again, `tonette-updating` in session storage has its number.

**When you press Save,** from version 0.1.5, the panel gives the same helper your changes, and for elements you picked the place in your code, the words on them and their attributes. That stays on your computer: the helper writes it in your project's files. For a few seconds `tonette-saved` in session storage says that it was just done, so the panel is open again if the page reloads.

**What you copy** is a list of sound changes. It can quote a short label from your page, like the word on a button, to say which one you mean. It never has what's typed in a field. Read it before you paste it, as your agent sends what it reads to its own provider.

## The website

[tonette.maybepratik.com](https://tonette.maybepratik.com) is where you try the sounds. What you change there stays in your browser.

| What                         | What happens to it                                                                                                                                                                                                    |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What you press               | Counted with Google Analytics: visits, links, copies, presets and settings. It sets cookies to tell visits apart. [The full list](development.md#whats-counted)                                                       |
| What you type                | Not sent to Analytics, and neither is the address of a site you match. Ad features are off                                                                                                                            |
| What you say about your app  | Read in your browser, in the library's search. Only which kind of app it was taken for is counted, like a game or a shop                                                                                              |
| What an agent asks at `/mcp` | Answered and forgotten. [Counted with Google Analytics](development.md#agents): which app, which tool and which preset. Never what was written, or who asked. The request can be in our host's logs for a short while |
| CSS or tokens you paste      | Read in your browser, and sent nowhere                                                                                                                                                                                |
| A link you match             | Sent to our server, which reads the page and forgets it. The request can be in our host's logs for a short while                                                                                                      |
| Your IP address              | Kept in the server's memory for up to a minute after you match a site, to limit how often that can be done                                                                                                            |

The server that reads a page [is careful about where it goes](matching-a-site.md#safety).

An ad blocker stops the counting in your browser, and everything still works.

## Clear it

In your browser's developer tools, open **Application** (Chrome, Edge) or **Storage** (Firefox, Safari), then **Local storage**, and choose the address. Remove the entries above.

Or paste this in the console, on that page. It also forgets anything you haven't put in your code:

```js
for (const key of Object.keys(localStorage))
  if (/^(tonette-|ui-sounds)/.test(key)) localStorage.removeItem(key);
```

## Reporting a problem

Found something that sends more than this page says, or a way to misuse the site? Please report it privately, as [SECURITY.md](../SECURITY.md) explains.

---

Next: [Architecture](architecture.md)
