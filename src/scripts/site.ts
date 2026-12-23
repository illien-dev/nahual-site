/** What every page does. */
import './dots.ts'
import { moves } from './motion.ts'

const all = <T extends Element>(selector: string, root: ParentNode = document) => [...root.querySelectorAll<T>(selector)]

for (const link of all<HTMLAnchorElement>('[data-lang]'))
  link.addEventListener('click', () => {
    try {
      localStorage.lang = link.dataset.lang
    } catch {}
  })

// The next page opens from here. See `first.js`.
addEventListener('click', ({ clientX, clientY, detail }) => {
  try {
    if (detail) sessionStorage.from = `${clientX} ${clientY}`
    else sessionStorage.removeItem('from')
  } catch {}
}, true)

setTimeout(() => document.querySelector('.top .logo')?.classList.add('awake'), 700)

// The big logo wakes when it is seen, and its eyes follow the pointer.
const big = document.querySelector<SVGElement>('.big')
if (big) {
  let near = false
  let frame = 0
  new IntersectionObserver(([entry]) => {
    near = entry!.isIntersecting
    big.classList.toggle('awake', near)
  }, { threshold: 0.6 }).observe(big)
  addEventListener('pointermove', ({ clientX, clientY }) => {
    if (!near || !moves()) return
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      const { left, top, width, height } = big.getBoundingClientRect()
      const [x, y] = [clientX - left - width / 2, clientY - top - height / 2]
      const far = Math.max(1, Math.hypot(x, y) / 12)
      big.style.setProperty('--look', `${x / far}px ${y / far}px`)
    })
  }, { passive: true })
}

for (const installer of all<HTMLElement>('[data-installer]')) {
  const button = installer.querySelector('button')!
  const label = button.querySelector('span')!
  const tile = installer.querySelector('.tile')!
  const go = (state: string) => {
    installer.dataset.state = state
    for (const el of all<HTMLElement>('.states [data-state]', installer)) el.hidden = el.dataset.state !== state
    button.disabled = state === 'working'
    label.textContent = (state === 'done' ? installer.dataset.close : installer.dataset.install)!
    tile.classList.toggle('awake', state === 'done')
  }
  button.addEventListener('click', () => {
    if (installer.dataset.state === 'done') return go('ready')
    go('working')
    setTimeout(go, 1500, 'done')
  })
}
