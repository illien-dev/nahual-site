;((root) => {
  // Spanish for browsers in Spanish, until the person chooses.
  const other = document.querySelector('link[hreflang=es]')
  let chosen
  try {
    chosen = localStorage.lang
  } catch {}
  if (other && root.lang === 'en' && (chosen || navigator.language).startsWith('es')) location.replace(new URL(other.href).pathname + location.hash)
  try {
    if (sessionStorage.still) root.classList.add('still')
  } catch {}
  // The new page opens from the place that was pressed.
  addEventListener('pagereveal', (event) => {
    if (!event.viewTransition) return
    root.classList.add('moved')
    const from = globalThis.navigation?.activation?.from?.url
    if (from && new URL(from).pathname.startsWith('/es/') !== (root.lang === 'es')) root.classList.add('translated')
    try {
      const [x, y] = sessionStorage.from.split(' ')
      root.style.setProperty('--x', `${x}px`)
      root.style.setProperty('--y', `${y}px`)
    } catch {}
  })
})(document.documentElement)
