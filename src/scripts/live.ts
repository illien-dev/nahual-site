/** The real extension on the pictures that the visitor can try. What it makes shows up in a corner. */
import { load, near, size } from './load.ts'

interface File {
  name: string
  fmt: string
  blob: Blob
  from: string
}

const live = document.querySelector<HTMLElement>('[data-live]')!
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// The extension is for computers and ignores fingers. Here a touch counts as resting the pointer.
addEventListener('click', (event) => {
  const { pointerType, target, clientX, clientY } = event as PointerEvent
  if (pointerType !== 'touch' || (target as Element).localName === 'nahual-ui') return
  for (const type of ['pointerover', 'pointermove']) target!.dispatchEvent(new PointerEvent(type, { clientX, clientY, bubbles: true, composed: true, pointerType: 'mouse' }))
})

/** The picture travels from where it was to the corner. */
function fly(from: string, target: HTMLElement) {
  const source = [...document.images].find((image) => image.src === from && image.classList.contains('picture'))
  if (!source || calm()) return
  const a = source.getBoundingClientRect()
  const b = target.getBoundingClientRect()
  const ghost = source.cloneNode() as HTMLImageElement
  ghost.className = 'ghost'
  ghost.alt = ''
  Object.assign(ghost.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` })
  document.body.append(ghost)
  const [x, y] = [b.left + b.width / 2 - a.left - a.width / 2, b.top + b.height / 2 - a.top - a.height / 2]
  target.style.opacity = '0'
  ghost
    .animate(
      [
        { opacity: 0.9, scale: 1, easing: 'cubic-bezier(.3, 0, .7, .6)' },
        { opacity: 1, translate: `${x * 0.45}px ${y * 0.45 - 40}px`, scale: 0.42, offset: 0.5, easing: 'cubic-bezier(.2, .5, .2, 1)' },
        { opacity: 1, translate: `${x}px ${y}px`, scale: b.width / a.width },
      ],
      { duration: 560 },
    )
    .finished.finally(() => {
      ghost.remove()
      target.style.opacity = ''
    })
}

let dock: HTMLElement | undefined
let timer = 0
document.addEventListener('nahual:file', ({ detail }: CustomEventInit<File>) => {
  const { name, fmt, blob, from } = detail!
  if (!dock) {
    dock = Object.assign(document.createElement('ul'), { className: 'dock panel folder files', ariaHidden: 'true', inert: true, popover: 'manual' })
    document.body.append(dock)
  }
  const picture = Object.assign(new Image(), { src: from, alt: '' })
  const text = (tag: string, value: string) => Object.assign(document.createElement(tag), { textContent: value })
  const li = document.createElement('li')
  li.append(picture, text('span', name), text('small', size(blob.size)), text('b', fmt))
  dock.replaceChildren(li)
  dock.showPopover()
  fly(from, picture)
  clearTimeout(timer)
  timer = window.setTimeout(() => dock!.hidePopover(), 3200)
})

const idle = globalThis.requestIdleCallback ?? setTimeout
const start = () => near(live, () => load(`${live.dataset.live}demo.js`), '800px')
if (document.readyState === 'complete') idle(start)
else addEventListener('load', () => idle(start))
