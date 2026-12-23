/** The real extension in the page: brings it, shows what it makes in the folder, and plays the example. */
import { load, near, size } from './load.ts'

interface File {
  name: string
  fmt: string
  blob: Blob
  from: string
}
declare global {
  var nahualDemo: { quiet: boolean; root?: ShadowRoot } | undefined
}

const MAX = 5
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const base = document.querySelector<HTMLElement>('[data-live]')!.dataset.live!
const stage = document.querySelector<HTMLElement>('[data-stage]')
const folder = document.querySelector<HTMLElement>('[data-folder]')
const list = folder?.querySelector('ul')
const clear = folder?.querySelector<HTMLElement>('[data-clear]')
const again = folder?.querySelector<HTMLElement>('[data-play]')

/** Ends the example. */
let playing: AbortController | undefined

// These run before those of the extension, which arrives later. During the example it only sees the pointer of the example.
const inside = ({ clientX: x, clientY: y }: PointerEvent, el = stage) => {
  const box = el?.getBoundingClientRect()
  return !!box && x > box.left && x < box.right && y > box.top && y < box.bottom
}
const mine = (event: Event) => {
  if (!playing || !event.isTrusted) return
  if (event.type !== 'pointerleave' && inside(event as PointerEvent)) playing.abort()
  else event.stopImmediatePropagation()
}
addEventListener('pointerover', mine, true)
addEventListener('pointermove', mine, true)
document.documentElement.addEventListener('pointerleave', mine)
for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart'])
  addEventListener(type, (event) => {
    if (!event.isTrusted) return
    if (globalThis.nahualDemo) nahualDemo!.quiet = false
    if (!again?.contains(event.target as Node)) playing?.abort()
  }, { capture: true, passive: true })
document.addEventListener('visibilitychange', () => playing?.abort())

/** Puts the pointer that the extension sees somewhere. */
function point(clientX: number, clientY: number) {
  const target = document.elementFromPoint(clientX, clientY) ?? document.documentElement
  for (const type of ['pointerover', 'pointermove']) target.dispatchEvent(new PointerEvent(type, { clientX, clientY, bubbles: true, composed: true, pointerType: 'mouse' }))
}
// The extension is for computers and ignores fingers. Here a touch counts as resting the pointer.
addEventListener('click', (event) => event instanceof PointerEvent && event.pointerType === 'touch' && (event.target as Element).localName !== 'nahual-ui' && point(event.clientX, event.clientY))

function row({ name, fmt, blob, from }: File, act?: string) {
  const li = document.createElement('li')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  if (act) link.setAttribute('aria-label', `${act} ${name}, ${size(blob.size)}`)
  const picture = new Image()
  picture.src = from
  picture.alt = ''
  const text = (tag: string, value: string) => Object.assign(document.createElement(tag), { textContent: value })
  link.append(picture, text('span', name), text('small', size(blob.size)), document.createElement('i'), text('b', fmt))
  li.dataset.bytes = String(blob.size)
  li.append(link)
  return li
}

function leave(li: HTMLElement) {
  if (li.dataset.gone) return
  li.dataset.gone = 'yes'
  const done = () => {
    URL.revokeObjectURL(li.querySelector('a')!.href)
    li.remove()
  }
  if (calm()) return done()
  const height = `${li.offsetHeight}px`
  li.animate([{ height }, { opacity: 0, translate: '24px 0', height, offset: 0.6 }, { opacity: 0, translate: '24px 0', height: 0, marginTop: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' }).finished.then(done)
}

const rows = () => [...(list?.children ?? [])].filter((li) => !(li as HTMLElement).dataset.gone) as HTMLElement[]

function measure() {
  const all = rows()
  const most = Math.max(...all.map((li) => Number(li.dataset.bytes)))
  for (const li of all) li.style.setProperty('--w', String(Number(li.dataset.bytes) / most))
  folder!.classList.toggle('full', all.length > 0)
  clear!.hidden = !all.length
  folder!.querySelector('.empty .logo')!.classList.toggle('awake', all.length > 0)
}

/** The picture travels from where it was to its place in the folder. */
function fly(from: string, li: HTMLElement) {
  const source = [...document.images].find((image) => image.src === from && image.classList.contains('picture') && image.checkVisibility() && image.getBoundingClientRect().bottom > 0)
  const target = li.querySelector('img')!
  if (!source || calm()) return
  const a = source.getBoundingClientRect()
  const b = target.getBoundingClientRect()
  const ghost = source.cloneNode() as HTMLImageElement
  ghost.className = 'ghost'
  ghost.alt = ''
  ghost.loading = 'eager'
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

/** The last file, for when the folder is not on the screen. */
let dock: HTMLElement | undefined
let timer = 0
function show(file: File) {
  dock ??= Object.assign(document.createElement('ul'), { className: 'dock panel folder' })
  dock.ariaHidden = 'true'
  dock.inert = true
  dock.popover = 'manual'
  const li = row(file)
  dock.replaceChildren(li)
  document.body.append(dock)
  dock.showPopover()
  fly(file.from, li)
  clearTimeout(timer)
  timer = window.setTimeout(() => dock!.hidePopover(), 3200)
}

document.addEventListener('nahual:file', ({ detail }: CustomEventInit<File>) => {
  const box = folder?.getBoundingClientRect()
  if (list) {
    const li = row(detail!, folder!.dataset.save)
    list.prepend(li)
    rows().slice(MAX).forEach(leave)
    measure()
    if (box!.bottom > 80 && box!.top < innerHeight - 80) return fly(detail!.from, li)
  }
  show(detail!)
})
document.addEventListener('nahual:real', () => {
  playing?.abort()
  again?.remove()
  const note = folder?.querySelector<HTMLElement>('.note')
  if (!note) return
  // What they copy goes to their clipboard and not here.
  folder!.querySelector('.empty p')!.textContent = note.dataset.real!
  note.remove()
})
clear?.addEventListener('click', () => {
  rows().forEach((li, i) => setTimeout(leave, i * 50, li))
  setTimeout(measure, rows().length * 50 + 40)
})
again?.addEventListener('click', () => play())

/** Plays the extension by itself: copies the first picture, then again in another format. */
async function play() {
  if (playing || !stage || !globalThis.nahualDemo) return
  const { signal } = (playing = new AbortController())
  const picture = stage.querySelector('img')!
  const cursor = document.createElement('div')
  cursor.className = 'cursor'
  cursor.popover = 'manual'
  document.body.append(cursor)
  nahualDemo!.quiet = true
  again!.dataset.playing = 'yes'

  const wait = (ms: number) =>
    new Promise<void>((resolve, reject) => {
      if (signal.aborted) return reject(signal.reason)
      const id = setTimeout(resolve, ms)
      signal.addEventListener('abort', () => (clearTimeout(id), reject(signal.reason)), { once: true })
    })
  async function find(selector: string, text = '') {
    for (let i = 0; i < 60; i++) {
      const found = [...(nahualDemo!.root?.querySelectorAll<HTMLElement>(selector) ?? [])].find((el) => el.checkVisibility() && el.textContent!.includes(text))
      if (found) return found
      await wait(50)
    }
    throw new Error(selector)
  }
  const box = picture.getBoundingClientRect()
  let at: [number, number] = [box.right - 20, box.bottom + 90]
  async function go(x: number, y: number) {
    // Above the button, which may have arrived later.
    if (cursor.matches(':popover-open')) cursor.hidePopover()
    cursor.showPopover()
    const ms = calm() ? 0 : 320 + Math.hypot(x - at[0], y - at[1]) * 0.9
    cursor.animate([{ translate: `${at[0]}px ${at[1]}px` }, { translate: `${x}px ${y}px` }], { duration: ms, easing: 'cubic-bezier(.5, 0, .2, 1)', fill: 'forwards' })
    at = [x, y]
    await wait(ms)
    point(x, y)
  }
  async function press(selector: string, text?: string) {
    await wait(260)
    const box = (await find(selector, text)).getBoundingClientRect()
    await go(box.left + box.width / 2, box.top + box.height / 2)
    cursor.classList.add('down')
    await wait(140)
    cursor.classList.remove('down')
    ;(await find(selector, text)).click()
  }

  try {
    await go(box.left + box.width * 0.62, box.top + box.height * 0.45)
    await press('.copy')
    // The button leaves after saying that it copied, and comes back when the pointer moves.
    await wait(2100)
    await go(box.left + box.width * 0.5, box.top + box.height * 0.38)
    await press('.more')
    await press('button', 'JPG')
    await wait(500)
    await press('.actions button')
    await wait(1500)
  } catch {
    // The person took over, or the picture is no longer there.
  }
  if (!signal.aborted) point(0, 0)
  playing = undefined
  delete again!.dataset.playing
  cursor.classList.add('gone')
  setTimeout(() => cursor.remove(), 300)
}

const seen = () => {
  try {
    const before = sessionStorage.seen
    sessionStorage.seen = '1'
    return !!before
  } catch {
    return true
  }
}

async function start() {
  await load(`${base}demo.js`)
  if (again) again.hidden = false
  const frame = document.querySelector<HTMLIFrameElement>('[data-settings]')
  if (frame)
    near(frame, () => {
      frame.addEventListener('load', () => {
        const main = frame.contentDocument?.querySelector('main')
        if (main) new ResizeObserver(() => (frame.style.height = `${Math.ceil(main.getBoundingClientRect().height)}px`)).observe(main)
        // On a phone it does not fit.
        new ResizeObserver(() => frame.style.setProperty('zoom', String(Math.min(1, frame.closest('.settings')!.clientWidth / 372)))).observe(frame.closest('.settings')!)
        frame.classList.add('there')
      })
      frame.src = frame.dataset.settings!
    }, '500px')
  const connection = (navigator as { connection?: { saveData?: boolean } }).connection
  if (stage && !calm() && !connection?.saveData && document.visibilityState === 'visible' && scrollY < 80 && !seen()) setTimeout(play, 900)
}
const idle = globalThis.requestIdleCallback ?? setTimeout
if (document.readyState === 'complete') idle(start)
else addEventListener('load', () => idle(start))
