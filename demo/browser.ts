/**
 * The parts of the browser that the extension uses, made with what any page has. The extension runs on them without
 * a change in its code: `scripts/sync.mjs` only tells it to look here for `chrome`, the clipboard and its other files.
 */
import { fileName } from '../../extension/src/shared/filename.ts'
import type { Format } from '../../extension/src/shared/formats.ts'
import type { Request } from '../../extension/src/shared/messages.ts'

type Listener = (...args: any[]) => unknown

export interface File {
  name: string
  fmt: Format
  blob: Blob
  how: 'copy' | 'save'
  /** Address of the image it was made from. */
  from: string
}

const event = () => {
  const listeners = new Set<Listener>()
  return {
    addListener: (listener: Listener) => void listeners.add(listener),
    removeListener: (listener: Listener) => void listeners.delete(listener),
    clear: () => listeners.clear(),
    fire(...args: unknown[]) {
      for (const listener of [...listeners]) listener(...args)
    },
  }
}

const base = (document.currentScript as HTMLScriptElement).src.replace(/[^/]+$/, '')
const tab = { id: 1, index: 0, get url() { return location.href } }
const tell = (name: string, detail?: unknown) => document.dispatchEvent(new CustomEvent(`nahual:${name}`, { detail }))

function run(file: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = base + file
    script.onload = () => (script.remove(), resolve())
    script.onerror = () => (script.remove(), reject(new Error(file)))
    document.head.append(script)
  })
}

/** Settings last as long as the tab. */
function area(name: string, start: Record<string, unknown>, changed: ReturnType<typeof event>) {
  const key = `nahual.${name}`
  let values: Record<string, unknown> = start
  try {
    values = { ...start, ...JSON.parse(sessionStorage.getItem(key) ?? '{}') }
  } catch {
    // Without storage they last as long as the page.
  }
  return {
    get: async (defaults: object) => structuredClone({ ...defaults, ...values }),
    async set(patch: Record<string, unknown>) {
      if (!Object.keys(patch).length) return
      values = structuredClone({ ...values, ...patch })
      try {
        sessionStorage.setItem(key, JSON.stringify(values))
      } catch {}
      changed.fire(Object.fromEntries(Object.entries(patch).map(([name, newValue]) => [name, { newValue }])))
    },
  }
}

function browser() {
  const messages = event()
  const commands = event()
  const pages = event()
  const changed = event()
  const toWorker = event()
  const toEngine = event()
  const encoders = new Set<Worker>()
  let engine = false
  /** The last image somebody acted on, because the clipboard does not know names. */
  let last = { name: '', url: '' }

  const put = (blob: Blob, fmt: Format, name: string, how: File['how']) => tell('file', { blob, fmt, name, how, from: last.url } satisfies File)

  /** Plays the helper: what it receives goes to the folder of the page. */
  function connectNative() {
    const answers = event()
    const answer = (value: object) => queueMicrotask(() => answers.fire(value))
    let file = { name: '', fmt: 'PNG' as Format }
    const parts: Uint8Array<ArrayBuffer>[] = []
    return {
      onMessage: answers,
      onDisconnect: event(),
      disconnect() {},
      postMessage(message: { op: string; name: string; fmt: Format; b64: string }) {
        if (message.op === 'begin') file = message
        else if (message.op === 'data') parts.push(Uint8Array.from(atob(message.b64), (c) => c.charCodeAt(0)))
        else {
          if (message.op === 'end') put(new Blob(parts), file.fmt, file.name, 'copy')
          answer({ ok: true })
        }
      },
    }
  }

  const chrome = {
    runtime: {
      id: 'demo',
      onInstalled: event(),
      connectNative,
      getURL: (path: string) => base + path,
      getPlatformInfo: async () => ({ os: 'win' }),
      sendMessage(request: Request) {
        if (request.op === 'copy' || request.op === 'save') last = request
        return new Promise((resolve) => messages.fire(request, { tab, frameId: 0, documentId: '1', url: location.href, origin: location.origin }, resolve))
      },
    },
    storage: { onChanged: changed, sync: area('sync', {}, changed), local: area('local', { helper: true }, changed) },
    i18n: { getUILanguage: () => document.documentElement.lang },
    commands: { onCommand: commands, getAll: async () => [{ name: 'copy', shortcut: 'Alt+C' }, { name: 'save', shortcut: 'Alt+S' }] },
    tabs: {
      query: async () => [tab],
      sendMessage: async (_: number, message: unknown) => void pages.fire(message),
      create: async ({ url }: { url: string }) => /^https?:/.test(url) && window.open(url),
    },
    scripting: {
      executeScript: async ({ files }: { files: string[] }) => run(files[0]!),
      getRegisteredContentScripts: async () => [],
      registerContentScripts: async () => {},
      updateContentScripts: async () => {},
    },
    offscreen: {
      hasDocument: async () => engine,
      createDocument: () => run('engine.js').then(() => void (engine = true)),
    },
    declarativeNetRequest: { getSessionRules: async () => [], updateSessionRules: async () => {} },
    downloads: {
      onChanged: event(),
      search: async () => [{ state: 'complete' }],
      async download({ url, filename }: { url: string; filename: string }) {
        const blob = await (await fetch(url)).blob()
        const extension = filename.split('.').pop()!
        put(blob, FORMATS[extension]!, filename, 'save')
        if (demo.quiet) return 1
        const link = document.createElement('a')
        link.href = url
        link.download = filename
        link.click()
        return 1
      },
    },
  }

  const withMessages = (onMessage: ReturnType<typeof event>) => ({ ...chrome, runtime: { ...chrome.runtime, onMessage } })
  return {
    /** What the page scripts see, and what the service worker sees. */
    page: withMessages(pages),
    worker: withMessages(messages),
    /** Of the service worker. */
    self: { addEventListener: (_: string, listener: Listener) => toWorker.addListener(listener), clients: { matchAll: async () => (engine ? [{ url: 'demo/engine.html', postMessage: (data: unknown) => toEngine.fire({ data }) }] : []) } },
    /** What the page of the converter calls `navigator.serviceWorker`. */
    container: {
      addEventListener: (_: string, listener: Listener) => toEngine.addListener(listener),
      startMessages() {},
      ready: Promise.resolve({ active: { postMessage: (data: unknown) => toWorker.fire({ data }) } }),
    },
    Worker: class extends Worker {
      constructor(file: string) {
        super(base + file)
        encoders.add(this)
      }
    },
    /** The converter leaves when nobody uses it. */
    close() {
      engine = false
      toEngine.clear()
      for (const encoder of encoders) encoder.terminate()
      encoders.clear()
    },
    /** The inside of the button. */
    root: undefined as ShadowRoot | undefined,
    /** While the example plays by itself, nothing touches the clipboard or the downloads of the person. */
    quiet: false,
    clipboard: {
      /** The page also shows what it copied, even when the browser does not let it use the clipboard. */
      async write(items: ClipboardItem[]) {
        const [type] = items[0]!.types
        const fmt = type === 'image/svg+xml' ? 'SVG' : 'PNG'
        const blob = await items[0]!.getType(type!)
        if (!demo.quiet) await navigator.clipboard?.write(items).catch(() => {})
        put(blob, fmt, fileName(last.name, fmt), 'copy')
      },
    },
    command: (op: string) => commands.fire(op, tab),
    /** The real extension is here too: two buttons on each image would only confuse. */
    async leave() {
      await chrome.storage.sync.set({ off: [location.hostname] })
      tell('real')
    },
  }
}

const FORMATS: Record<string, Format> = { png: 'PNG', jpg: 'JPG', webp: 'WebP', avif: 'AVIF', gif: 'GIF', tif: 'TIFF', bmp: 'BMP', ico: 'ICO', svg: 'SVG' }

const demo = browser()
Object.assign(globalThis, { nahualDemo: demo })

new MutationObserver((changes, watcher) => {
  for (const { addedNodes } of changes)
    for (const node of addedNodes)
      if (node instanceof HTMLElement && node.localName === 'nahual-ui' && node !== demo.root?.host) {
        watcher.disconnect()
        demo.leave()
      }
}).observe(document.documentElement, { childList: true })

addEventListener('keydown', (event) => {
  const op = event.altKey && !event.ctrlKey && !event.metaKey && { KeyC: 'copy', KeyS: 'save' }[event.code]
  if (!op) return
  event.preventDefault()
  demo.command(op)
})
