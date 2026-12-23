const loading = new Map<string, Promise<void>>()

/** Runs a script of the demo, once. */
export function load(address: string): Promise<void> {
  if (!loading.has(address))
    loading.set(
      address,
      new Promise((resolve, reject) => {
        const script = document.createElement('script')
        script.src = address
        script.onload = () => resolve()
        script.onerror = reject
        document.head.append(script)
      }),
    )
  return loading.get(address)!
}

/** The first time an element is close to the screen. */
export function near(el: Element, act: () => void, rootMargin = '0px') {
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some(({ isIntersecting }) => isIntersecting)) return
    observer.disconnect()
    act()
  }, { rootMargin })
  observer.observe(el)
}

const LANG = document.documentElement.lang
/** As the extension writes it. */
export const size = (bytes: number) =>
  bytes >= 999_500 ? `${(bytes / 1e6).toLocaleString(LANG, { maximumFractionDigits: 1 })} MB` : `${Math.max(1, Math.round(bytes / 1000))} KB`
