/** Turns the drawings of `art/` into the pictures of the site, each one in a format of its own: `node scripts/art.mjs`. */
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
mkdirSync('public/art', { recursive: true })
const drawing = (name) => sharp(readFileSync(`art/${name}.svg`))
await Promise.all([
  drawing('jaguar').avif({ quality: 62, effort: 9, chromaSubsampling: '4:4:4' }).toFile('public/art/jaguar.avif'),
  // Its name lies on purpose: the page uses it to show that Nahual reads the file and not the name.
  drawing('owl').webp({ quality: 82, effort: 6, smartSubsample: true }).toFile('public/art/tecolote.jpg'),
  drawing('axolotl').png({ palette: true, colours: 64, effort: 10, compressionLevel: 9 }).toFile('public/art/axolotl.png'),
  drawing('rabbit').jpeg({ quality: 84, mozjpeg: true, chromaSubsampling: '4:4:4' }).toFile('public/art/rabbit.jpg'),
])
writeFileSync('public/art/serpent.svg', readFileSync('art/serpent.svg'))
for (const name of ['jaguar.avif', 'tecolote.jpg', 'axolotl.png', 'rabbit.jpg', 'serpent.svg']) console.log(statSync(`public/art/${name}`).size, name)
