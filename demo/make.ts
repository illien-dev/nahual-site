/** Makes files with the converter of the extension, for the pages that compare formats. */
import type { EncodeReply, EncodeRequest } from '../../extension/src/engine/encode.worker.ts'
import type { Format } from '../../extension/src/shared/formats.ts'
import { slider } from '../../extension/src/shared/slider.ts'

const base = (document.currentScript as HTMLScriptElement).src.replace(/[^/]+$/, '')
let worker: Worker | undefined
let last: Promise<unknown> = Promise.resolve()

/** One at a time. Nothing when this browser cannot make it. */
function make(source: Blob, fmt: Format, q = 85): Promise<Blob | undefined> {
  const next = last.then(
    () =>
      new Promise<Blob | undefined>((resolve) => {
        worker ??= new Worker(`${base}encode.js`)
        worker.onmessage = ({ data }: MessageEvent<EncodeReply>) => resolve('blob' in data ? data.blob : undefined)
        worker.onerror = () => resolve(undefined)
        worker.postMessage({ source, job: { fmt, q, png: 0, intact: false }, copy: false } satisfies EncodeRequest)
      }),
  )
  last = next
  return next
}

declare global {
  var nahualMake: { make: typeof make; slider: typeof slider }
}
globalThis.nahualMake = { make, slider }
