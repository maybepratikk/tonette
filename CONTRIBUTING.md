# Contributing

Thanks for helping with Tonette. It's a small personal project, so every report and fix makes a real difference.

## Ways to help

|                                | How                                                                                                                                                                                                                                                                     |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Try it on your setup**       | Add it to your app and [send a setup report](https://github.com/maybepratikk/tonette/issues/new?template=setup_report.yml), even if everything just worked. Frameworks and component libraries that aren't in [the list](README.md#project-status) are the most useful. |
| **Report a bug**               | [Open a bug report](https://github.com/maybepratikk/tonette/issues/new?template=bug_report.yml). Look in [Troubleshooting](docs/troubleshooting.md) first.                                                                                                              |
| **Suggest something**          | [Open a feature request](https://github.com/maybepratikk/tonette/issues/new?template=feature_request.yml). Start with the problem, then your idea.                                                                                                                      |
| **Fix the docs**               | Something wrong or unclear? A pull request is welcome, no issue needed.                                                                                                                                                                                                 |
| **Fix a bug or add a feature** | For anything bigger than a small fix, open an issue first, so we agree on the approach before you spend time on it.                                                                                                                                                     |

**Security problems** are reported privately, never in a public issue. See [SECURITY.md](SECURITY.md).

## Working on the code

You need [Node.js](https://nodejs.org) 22.13 or later, [pnpm](https://pnpm.io) 11, and a licence key for the [icons](docs/development.md#icons).

```bash
pnpm install
pnpm dev    # the site at http://localhost:3000
```

[Architecture](docs/architecture.md) explains how it fits together, and [Development](docs/development.md) the scripts, adding a sound, and releases. `AGENTS.md` has the rules that are easy to break without knowing, with the reasons. It starts with a list of the ones beside the code, such as `toolbar/AGENTS.md`: read those for what you change.

## Pull requests

- Keep each one to a single change.
- Run `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm format:check` and `pnpm build`. If you touched `package/`, `runtime/`, `toolbar/` or `src/lib/`, run `pnpm build:package` too. It stops if an app's sounds would change. GitHub runs [those that need no icons](docs/development.md#scripts) for every pull request.
- Listen to what you changed, in the site and in an app.
- Update the docs in the same pull request: the [README](README.md), [`docs/`](docs/), and [`package/README.md`](package/README.md) for the npm page.

## Writing docs

People who design read these as well as people who code, so:

- Use plain words and short sentences. Say what someone hears and sees.
- Name things the way the panel does: Select, Copy prompt, All sounds.
- Put a command in a code block of its own, so it's easy to copy.
- Only say what's true today, and what hasn't been tested.
