/** The two examples of the first page that play by themselves: the button at work, and the settings. */
import { changed, moves } from './motion.ts'

const find = <T extends Element = HTMLElement>(selector: string, root: ParentNode) => root.querySelector<T>(selector)!
const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
const near = (n: number) => String(Math.max(-1, Math.min(1, n)).toFixed(2))

/** The pointer of an example, which rests while nobody can see it. */
function actor(root: HTMLElement) {
  const pointer = find<SVGElement>('[data-pointer]', root)
  const waiting: (() => void)[] = []
  let seen = false
  let over = false
  let at: [number, number] | undefined

  const on = () => seen && moves() && !document.hidden
  const wake = () => {
    root.classList.toggle('playing', on())
    if (on()) for (const go of waiting.splice(0)) go()
  }
  new IntersectionObserver(([entry]) => {
    seen = entry!.isIntersecting
    wake()
  }).observe(root)
  changed(wake)

  /** Until then, and for as long as the example has to rest. */
  const rest = async (ms: number) => {
    await pause(ms)
    if (!on()) await new Promise<void>((resolve) => waiting.push(resolve))
  }
  /** The same for the pointer, which may have left for good. */
  const wait = async (ms: number) => {
    await rest(ms)
    if (over) await new Promise(() => {})
  }
  // Every animal blinks and moves its ears now and then. Between one and the next, nothing has to be drawn.
  root.querySelectorAll<SVGElement>('[data-pic]').forEach(async (picture, i) => {
    const set = async (name: string, value: string, ms: number) => {
      picture.style.setProperty(name, value)
      await pause(ms)
    }
    for (await rest(1200 + i * 900); ; await rest(1500 + Math.random() * 2500)) {
      await set('--lid', '.08', 120)
      await set('--lid', '1', 0)
      if (Math.random() < 0.5) continue
      await rest(600)
      await set('--ear', '-6deg', 220)
      await set('--ear', '4deg', 220)
      await set('--ear', '0deg', 0)
    }
  })
  /** Where something is inside the example. */
  const box = (el: Element) => {
    const [a, b] = [root.getBoundingClientRect(), el.getBoundingClientRect()]
    return { x: b.x - a.x, y: b.y - a.y, w: b.width, h: b.height }
  }
  async function go(x: number, y: number) {
    if (!at) {
      at = [root.offsetWidth / 2, root.offsetHeight]
      pointer.style.translate = `${at[0]}px ${at[1]}px`
      pointer.getBoundingClientRect()
    }
    const ms = 300 + Math.hypot(x - at[0], y - at[1]) * 0.9
    pointer.style.transitionDuration = `${ms}ms, .12s, .3s`
    pointer.style.translate = `${x}px ${y}px`
    pointer.style.opacity = '1'
    at = [x, y]
    // The animals look at it.
    for (const picture of root.querySelectorAll<SVGElement>('[data-pic]')) {
      const b = box(picture)
      picture.style.setProperty('--ex', near((x - b.x - b.w / 2) / 300))
      picture.style.setProperty('--ey', near((y - b.y - b.h / 2) / 240))
    }
    await wait(ms)
  }
  async function press(el: HTMLElement) {
    const { x, y, w, h } = box(el)
    await go(x + w / 2, y + h / 2)
    el.classList.add('hot')
    await wait(220)
    pointer.style.scale = '0.82'
    await pause(130)
    pointer.style.scale = ''
    await wait(90)
    el.classList.remove('hot')
  }
  return {
    on,
    wait,
    box,
    go,
    press,
    leave() {
      over = true
      pointer.style.opacity = '0'
    },
  }
}

/** Copies and downloads the pictures, one after another, without end. */
async function example(root: HTMLElement) {
  const { on, wait, box, go, press } = actor(root)
  const [bar, done, options, flying, list] = ['[data-bar]', '[data-done]', '[data-options]', '[data-flying]', '.files'].map((name) => find(name, root)) as [HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement]
  const text = JSON.parse(find('script', root).textContent!) as { copied: string; saved: string; copy: string; choices: Record<string, [string, string]> }
  const picture = (name: string) => find<SVGElement>(`[data-pic=${name}]`, root)

  const place = (el: HTMLElement, right: number, y: number) => (el.style.translate = `calc(${Math.max(right, el.offsetWidth)}px - 100%) ${y}px`)
  const show = (el: HTMLElement, visible = true) => el.classList.toggle('on', visible)
  function choose(fmt: string) {
    for (const choice of root.querySelectorAll<HTMLElement>('.choice')) choice.classList.toggle('chosen', choice.dataset.fmt === fmt)
    const [size, how] = text.choices[fmt]!
    find('.size b', options).textContent = size
    find('.size span', options).textContent = how
    find('[data-do=go]', options).textContent = `${text.copy} ${fmt}`
  }
  /** The buttons on a picture. */
  function point(name: string, original: string) {
    const b = box(picture(name))
    bar.dataset.size = b.w < 220 ? 'short' : b.w < 340 ? 'column' : 'wide'
    find('.original b', bar).textContent = original
    place(bar, b.x + b.w - 12, b.y + 12)
    show(bar)
    return b
  }
  /** The picture travels to the folder, where its file waits for it at the top. */
  async function send(name: string, fmt: string) {
    const li = find(`[data-file="${name} ${fmt}"]`, list)
    const others = [...list.children].filter((other) => other !== li) as HTMLElement[]
    const before = others.map((other) => other.offsetTop)
    const [a, first] = [box(picture(name)), box(list)]
    find('use', flying).setAttribute('href', `#${name}`)
    Object.assign(flying.style, { width: `${a.w}px`, height: `${a.h}px` })
    const small = 48 / a.h
    const [x, y] = [first.x + 8, first.y + 10]
    flying.animate(
      [
        { opacity: 0.95, transform: `translate(${a.x}px, ${a.y}px)`, easing: 'cubic-bezier(.3, 0, .7, .6)' },
        { opacity: 1, transform: `translate(${a.x + (x - a.x) / 2}px, ${a.y + (y - a.y) / 2 - 30}px) scale(${0.5 + small * 0.3})`, offset: 0.5, easing: 'cubic-bezier(.2, .5, .2, 1)' },
        { opacity: 1, transform: `translate(${x}px, ${y}px) scale(${small})` },
      ],
      { duration: 720 },
    )
    li.animate([{}, { opacity: 0, scale: 0.94 }], { duration: 240, fill: 'forwards' })
    await pause(260)
    list.prepend(li)
    others.forEach((other, i) => other.animate([{ translate: `0 ${before[i]! - other.offsetTop}px` }, { translate: '0' }], { duration: 500, easing: 'cubic-bezier(.16, 1, .3, 1)' }))
    await pause(420)
    for (const animation of li.getAnimations()) animation.cancel()
    li.animate([{ scale: 0.94 }, {}], { duration: 400, easing: 'cubic-bezier(.16, 1, .3, 1)' })
  }

  // Without movement there is a button on the first picture.
  const rest = () => {
    if (on()) return
    for (const el of [done, options]) show(el, false)
    point('fox', 'AVIF')
  }
  new ResizeObserver(rest).observe(root)

  await wait(700)
  for (;;)
    for (const [name, original, fmt, how] of [
      ['fox', 'AVIF', 'WebP'],
      ['owl', 'JPG', 'PNG', 'copy'],
      ['fox', 'AVIF', 'ICO'],
      ['hare', 'WebP', 'PNG', 'save'],
    ] as const) {
      const b = box(picture(name))
      const right = b.x + b.w - 12
      await go(b.x + b.w * 0.46, b.y + b.h * 0.72)
      point(name, original)
      await wait(420)
      if (how) await press(find(`[data-do=${how === 'save' && bar.dataset.size === 'short' ? 'copy' : how}]`, bar))
      else {
        choose('PNG')
        await press(find('[data-do=more]', bar))
        place(options, right, b.y + 64)
        show(options)
        await wait(420)
        await press(find(`[data-fmt=${fmt}]`, options))
        choose(fmt)
        await wait(520)
        await press(find('[data-do=go]', options))
        show(options, false)
      }
      find('span', done).textContent = `${how === 'save' ? text.saved : text.copied} ${fmt}`
      place(done, right, b.y + 12)
      show(bar, false)
      show(done)
      await send(name, fmt)
      await wait(1000)
      show(done, false)
      await wait(350)
    }
}

/** Chooses in the settings, and the button of the picture changes with them. Ends when somebody else chooses. */
async function settings(root: HTMLElement) {
  const { wait, press, leave } = actor(root)
  const [photo, bar, cat] = [find('.photo', root), find('.photo .bar', root), find<SVGElement>('[data-pic]', root)]
  let corner = 'tr'
  function place() {
    const [down, left] = [corner[0] === 'b', corner[1] === 'l']
    bar.style.translate = `${left ? 12 : photo.offsetWidth - bar.offsetWidth - 12}px ${down ? photo.offsetHeight - bar.offsetHeight - 12 : 12}px`
    cat.style.setProperty('--ex', left ? '-.8' : '.8')
    cat.style.setProperty('--ey', down ? '.8' : '-.8')
  }
  function choose(button: HTMLElement) {
    for (const other of button.parentElement!.children) other.ariaPressed = String(other === button)
    if (button.dataset.fmt) find('[data-now]', bar).textContent = button.dataset.fmt
    else corner = button.dataset.corner!
    place()
  }
  new ResizeObserver(place).observe(photo)
  for (const button of root.querySelectorAll('button'))
    button.addEventListener('click', () => {
      leave()
      choose(button)
    })

  await wait(700)
  for (;;)
    for (const name of ['fmt=WebP', 'corner=br', 'fmt=JPG', 'corner=bl', 'fmt=AVIF', 'corner=tl', 'fmt=PNG', 'corner=tr']) {
      const button = find(`[data-${name}]`, root)
      await press(button)
      choose(button)
      await wait(1300)
    }
}

example(find('[data-example]', document))
settings(find('[data-settings]', document))
