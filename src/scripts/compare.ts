import { load, near, size } from './load.ts'

const root = document.querySelector<HTMLElement>('[data-compare]')!
const get = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!
const split = get('.split')
const line = get('.line')
const result = get<HTMLImageElement>('[data-result]')
const text = root.dataset

function divide(at: number) {
  const value = Math.min(100, Math.max(0, at))
  split.style.setProperty('--at', `${value}%`)
  line.ariaValueNow = String(Math.round(value))
}
const follow = ({ clientX }: PointerEvent) => {
  const { left, width } = split.getBoundingClientRect()
  divide(((clientX - left) / width) * 100)
}
split.addEventListener('pointerdown', (event) => {
  if (event.button) return
  split.setPointerCapture(event.pointerId)
  split.classList.add('held')
  follow(event)
})
split.addEventListener('pointermove', (event) => split.hasPointerCapture(event.pointerId) && follow(event))
split.addEventListener('lostpointercapture', () => split.classList.remove('held'))
line.addEventListener('keydown', (event) => {
  const step = { ArrowLeft: -2, ArrowDown: -2, ArrowRight: 2, ArrowUp: 2, PageDown: -10, PageUp: 10, Home: -100, End: 100 }[event.key]
  if (!step) return
  event.preventDefault()
  divide(Number(line.ariaValueNow) + step)
})

near(root, async () => {
  const [original] = await Promise.all([fetch(result.src).then((response) => response.blob()), load(`${text.compare}make.js`)])
  const { make, slider } = (globalThis as never as { nahualMake: { make(source: Blob, fmt: string, q: number): Promise<Blob | undefined>; slider(...args: unknown[]): { el: HTMLElement } } }).nahualMake
  let fmt = 'WebP'
  let q = 85
  let busy = false
  let stale = false

  async function update() {
    stale = busy
    if (busy) return
    busy = true
    root.classList.add('busy')
    const asked = fmt
    const file = await make(original, asked, q)
    busy = false
    root.classList.remove('busy')
    if (file) {
      const before = result.src
      result.src = URL.createObjectURL(file)
      if (before.startsWith('blob:')) result.decode().catch(() => {}).then(() => URL.revokeObjectURL(before))
    }
    get('[data-tag]').textContent = asked
    const percent = file ? Math.round((file.size / original.size - 1) * 100) : 0
    get('[data-size]').textContent = file ? size(file.size) : '–'
    get('[data-ratio]').textContent = !file ? text.failed! : Math.abs(percent) < 3 ? text.same! : Math.abs(percent) + (percent < 0 ? text.less! : text.more!)
    if (stale) update()
  }

  const quality = slider({ 'aria-label': text.quality }, [10, 100, q], String, (value: number) => {
    q = value
    get('output').textContent = String(value)
    update()
  })
  get('[data-slider]').replaceWith(quality.el)
  for (const button of root.querySelectorAll<HTMLElement>('.segments button'))
    button.addEventListener('click', () => {
      for (const other of root.querySelectorAll('.segments button')) other.ariaPressed = String(other === button)
      fmt = button.textContent!
      const fixed = fmt === 'PNG'
      get('.quality').classList.toggle('off', fixed)
      quality.el.ariaDisabled = String(fixed)
      update()
    })
  update()
}, '300px')
