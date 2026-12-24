# Security

## Reporting a problem

Please report security problems privately, not in a public issue. Open the repository's **Security** tab and choose **Report a vulnerability**. Only the maintainer sees it.

It helps to say:

- what someone could do, and what they need for it first
- the steps to see it, or a small example
- your browser, and the version of the package

Tonette is a personal project, looked after in spare time. Reports are read and answered as soon as that allows. Please give a reasonable amount of time for a fix before you share the details.

## What it's about

- **The package:** what listens to an app, what plays, and the panel (`package/`, `toolbar/`, `src/lib/`).
- **The website:** above all `/design`, which opens addresses that strangers type (`src/lib/read-site.ts`), and what reads the pages it finds.

Problems in React, Next.js or Vercel belong with those projects.

## Which versions

The latest `main`, and the latest [`tonette`](https://www.npmjs.com/package/tonette) on npm.

## How it's protected

- In a live app the package sends nothing. On localhost, the panel asks npm for the newest version, and takes only a version number from the answer. Nothing is installed until someone presses **Update**, and then only if the app's config has [the helper](docs/toolbar.md#update-it): it runs in development, answers only pages on the same computer (from 0.1.5, only with a key that your app's page is given), and can only install a newer version of Tonette or, from 0.1.5, save the panel's changes in your project's own code. It takes names, numbers and plain words for that, never code, and writes nowhere else.
- It has no dependencies, and shows nothing it didn't make itself. [Privacy](docs/privacy.md) lists what's stored.
- The panel isn't in a production build.
- `/design` only connects to public addresses, only on ports 80 and 443, and reads at most 8 MB. [Matching a site](docs/matching-a-site.md#safety) has the rest.
