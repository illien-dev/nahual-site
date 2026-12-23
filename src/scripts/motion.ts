/** Whether things may move by themselves: not with reduced motion, and not when the person stopped them. */
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const root = document.documentElement
const buttons = document.querySelectorAll<HTMLElement>('[data-still]')
const acts: (() => void)[] = []

export const moves = () => !calm.matches && !root.classList.contains('still')
/** Runs when the answer may have changed. */
export const changed = (act: () => void) => void acts.push(act)

function tell() {
  for (const button of buttons) {
    const { still, moving } = button.dataset
    const text = (root.classList.contains('still') ? still : moving)!
    if (button.ariaLabel) button.ariaLabel = text
    else button.textContent = text
  }
  for (const act of acts) act()
}
for (const button of buttons)
  button.addEventListener('click', () => {
    const still = root.classList.toggle('still')
    try {
      sessionStorage.still = still ? '1' : ''
    } catch {}
    tell()
  })
calm.addEventListener('change', tell)
document.addEventListener('visibilitychange', tell)
// `first.js` may have stopped them already.
queueMicrotask(tell)
