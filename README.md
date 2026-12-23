# nahual-site

The website of [Nahual](../README.md), the browser extension that copies any image in any format. Astro is its only dependency, and what it publishes are files: there is nothing running on a server.

It lives as a submodule in `site/`, inside the repository of the extension, but it is built and published by itself.

```
npm install
npm run dev       # http://localhost:4321
npm run build     # dist/
npm run sync      # brings the extension to the demo again; needs `cargo xtask build` in the other repository
npm test          # needs the other repository around it, for Playwright and its isolated clipboard
```

## Two lines to know

`src/site.json` has the address of the site and the page of the Chrome Web Store that every "Add to browser" button opens. The address is also in `wrangler.jsonc` and `public/robots.txt`.

## Publishing

Cloudflare builds this repository by itself (Workers & Pages, `nahual-site`):

- A pull request is built and checked, and nothing is published.
- When it is merged into `main`, the site is built again and published at <https://nahual.illien.dev> in about a minute.

`wrangler.jsonc` has the domain, and `.node-version` a version of Node that Cloudflare has ready. A change in the extension reaches the site through a pull request here too, with the result of `npm run sync`.

## How the demo works

The buttons, the panel, the settings and the converter are those of the extension. `scripts/sync.mjs` packs them from `../extension/src`, and `demo/browser.ts` plays the part of the browser: messages, settings, downloads and the clipboard. The result is committed in `public/demo/`, in a folder named after its content.

What is different from the extension, and only here:

- What is copied also lands in the folder of the page. PNG and SVG go to the clipboard too, except while the example plays by itself.
- A PNG for the clipboard is compressed, because here it becomes a file.
- A finger counts as the pointer.
- If the person already has the extension, the demo leaves and the buttons are theirs.

Nothing of it is requested until the page has finished loading, and the converter waits until something has to be converted.

## Design

- **Subject.** The extension is the page. Text says what cannot be tried.
- **World.** That of the brand: papel, obsidiana and cempasúchil in flat fields, with dark pieces of the product on top. Colors, slider and logo come from the extension (`src/extension.css`, written by the sync). Titles in Outfit, everything else in the letter of the system.
- **Movement.** One idea, the moon that changes shape: the logo wakes when something happens, buttons fill from their logo, and each page opens as a circle from where it was pressed. Pieces come and go with the scroll through CSS alone, and everything is visible without movement and without scripts.
- **Pictures.** Drawn for the site in `art/draw.py`. `node scripts/art.mjs` turns each into a different format. `tecolote.jpg` is a WebP on purpose.

The letter is [Outfit](https://github.com/Outfitio/Outfit-Fonts), under the [SIL Open Font License](public/fonts/OFL.txt), cut to the letters of English and Spanish.
