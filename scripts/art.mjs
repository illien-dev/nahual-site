/** Turns the drawings of `art/` into the pictures of the site, each one in a format of its own: `node scripts/art.mjs`. */
import { mkdirSync, readFileSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
mkdirSync('public/art', { recursive: true })
const drawing = (name) => sharp(readFileSync(`art/${name}.svg`))
const webp = { quality: 82, effort: 6, smartSubsample: true }
const files = await Promise.all([
  drawing('fox').avif({ quality: 62, effort: 9, chromaSubsampling: '4:4:4' }).toFile('public/art/fox.avif'),
  drawing('owl').jpeg({ quality: 84, mozjpeg: true, chromaSubsampling: '4:4:4' }).toFile('public/art/owl.jpg'),
  drawing('hare').webp(webp).toFile('public/art/hare.webp'),
  // Its name lies on purpose: the page uses it to show that Nahual reads the file and not the name.
  drawing('raccoon').webp(webp).toFile('public/art/raccoon.jpg'),
])
for (const { format, width, height, size } of files) console.log(format, `${width} × ${height}`, size)
