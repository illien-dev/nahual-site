# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
Astro, the only dependency. Static files on Cloudflare at nahual.illien.dev. This site is a git submodule of the repository of the extension.

## Users
People who take images from web pages: for chats, documents, slides, designs, shops. They are on a desktop browser based on Chromium, in the middle of something else, and want the image in a format that the other program accepts.

## Product Purpose
Nahual is a browser extension that puts two buttons on any image you point at: copy and download. The person chooses format and quality, and always sees the real original format. The site has to make this understood by using it, and lead to the Chrome Web Store.

## Positioning
It converts on the computer of the person, tells the real format of the file even when its name says another, and shows the real size of the result before copying. Other extensions send the image away, or only change its extension.

## Operating Context
Desktop browsers with Chromium 157 or later: Chrome, Brave, Edge. Formats: PNG, JPG, WebP, AVIF, GIF, TIFF, BMP, ICO, and SVG when the original is SVG. The optional helper is for Windows 10 (1809) or later, 64 bits.

## Capabilities and Constraints
- Browsers only let extensions copy PNG (and SVG). The helper for Windows copies the other formats as files.
- An animated GIF converted to another format keeps its first frame.
- English by default, Spanish when the browser is in Spanish, and it can be changed.
- The helper is not signed yet, so Windows may show a warning.
- Not published in the Chrome Web Store yet, so the button of the site leads to a provisional address.

## Brand Commitments
- Name Nahual, wordmark in lower case. Logo, palette and motion of `../brand/` (cempasúchil, obsidiana, papel). Cempasúchil is a surface, never text or lines on a light ground.
- The logo changes shape: asleep it is a full moon, awake one half has turned into the animal.
- The person asked for a clean and simple design that focuses on the extension itself, with their reference of dark floating panels on a flat field; for motion everywhere, in and out; for no generic controls; and for the smallest and fastest site possible.
- They also asked for an example that never stops and is the same for everyone, for a background that moves (they chose the dots), and for less of a Mexican look: forest animals, and nothing that recalls the Day of the Dead.

## Evidence on Hand
- The extension itself, which runs on some pictures of the page (`demo/`).
- Measurements in `../docs/performance.md`.
- No users, reviews, ratings or press yet: never write any.

## Product Principles
1. Show it working before explaining it.
2. Every number on the page is measured, also those of the drawn example.
3. What the demo does differently from the extension is said next to it.
4. Nothing is loaded before it is needed.

## Accessibility & Inclusion
WCAG 2.2 AA. Everything works with the keyboard, without animations, and the texts are there without JavaScript.
