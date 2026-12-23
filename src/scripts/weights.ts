import { load, near, size } from './load.ts'

const sky = document.querySelector<HTMLElement>('[data-weights]')!
const { weights, working, failed } = sky.dataset

near(sky, async () => {
  const [source] = await Promise.all([fetch('/art/jaguar.avif').then((response) => response.blob()), load(`${weights}make.js`)])
  const { make } = (globalThis as never as { nahualMake: { make(source: Blob, fmt: string): Promise<Blob | undefined> } }).nahualMake
  for (const li of sky.querySelectorAll<HTMLElement>('[data-fmt]')) {
    const output = li.querySelector('output')!
    output.textContent = working!
    const file = await make(source, li.dataset.fmt!)
    output.textContent = file ? size(file.size) : failed!
    if (!file) continue
    // The area, and not the width, is the weight.
    li.style.setProperty('--d', String(Math.sqrt(file.size) * 0.23))
    li.classList.add('up')
  }
})
