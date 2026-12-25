# @mikinho/active-links

Copyright (c) 2025 Michael Welter <me@mikinho.com>

[![NPM Version](https://img.shields.io/npm/v/@mikinho/active-links.svg)](https://www.npmjs.com/package/@mikinho/active-links)
![GitHub Release](https://img.shields.io/github/v/release/mikinho/active-links?style=flat-square)
![File Size](https://img.shields.io/github/size/mikinho/active-links/dist/active-links.min.js?style=flat-square&label=minified%20size)
![License](https://img.shields.io/github/license/mikinho/active-links?style=flat-square)

A lightweight, high-performance script that automatically adds `is-active` and `is-ancestor` classes to your navigation links.

## Features

* **Fast**: Uses `document.links`, cached loops, and skips non-HTTP protocols.
* **Smart**: Handles query strings (`?a=1&b=2` == `?b=2&a=1`) and normalizes trailing slashes.
* **Zero Dependencies**: Drop it in and it works.

## Matching and updates

An exact URL gets `is-active`. Only a strict parent path gets `is-ancestor`.
For example, at `/apps/item`, `/apps` is an ancestor and `/app` is not.
The root, links with non-ignored query parameters and fragment links
require an exact match. The script removes only classes it added.

Navigation updates existing links. A mutation observer also handles links
inserted later and changes to their `href` attributes.

## Installation & Usage

### Option 1: CDN (Easiest)
Place this at the end of your `<body>` tag:

#### jsdelivr
```html
<script src="https://cdn.jsdelivr.net/gh/mikinho/active-links@latest/dist/active-links.min.js" defer></script>
```

#### unpkg
```html
<script src="https://unpkg.com/@mikinho/active-links@latest/dist/active-links.min.js" defer></script>
```

### Option 2: NPM

```bash
npm install @mikinho/active-links
```

#### Usage with Fastify

```JavaScript
const path = require("node:path");
const fastify = require("fastify")();

fastify.register(require("@fastify/static"), {
    root: path.join(__dirname, "node_modules/@mikinho/active-links/dist"),
    prefix: "/s/js/",
    decorateReply: false
});
```

#### Usage with Express

```JavaScript
const express = require("express");
const app = express();
const path = require("path");

app.use("/s/js", express.static(path.join(__dirname, "node_modules/@mikinho/active-links/dist")));
```

## Browser tests

Use Node.js 24 and an installed Chrome browser. Run `npm install`, then
`npm run build` and `npm test`. To test Microsoft Edge instead, run
`BROWSER_CHANNEL=msedge npm test`. The tests use synthetic pages and
exercise the source and both distribution files.

## Publishing

```bash
git commit -sam "Blah blah blah"
npm version patch
git push --tags
```
