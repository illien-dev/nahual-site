/**
 * The dots behind every page. Where there is a `.face` they grow into the moon of the logo, which turns into one animal
 * after another. The graphics card draws them all; without one, `site.css` leaves them still and only the figure moves.
 */
import { changed, moves } from './motion.ts'

/** The ears of each shape: angle, half width, height, and how pointed they are. */
const SHAPES = [
  [],
  [-0.66, 0.36, 0.5, 1, 0.66, 0.36, 0.5, 1],
  [-0.3, 0.2, 0.85, 0.45, 0.3, 0.2, 0.85, 0.45],
  [-0.72, 0.34, 0.2, 1, 0.72, 0.34, 0.2, 1, 3.1416, 0.5, 0.1, 1],
  [-0.7, 0.44, 0.72, 1, 0.7, 0.44, 0.72, 1, 3.1416, 0.9, 0.3, 1],
  [-0.8, 0.33, 0.24, 0.4, 0.8, 0.33, 0.24, 0.4],
].map((ears) => new Float32Array(12).fill(1).map((_, i) => ears[i] ?? (i % 4 === 2 ? 0 : 1)))
/** Seconds that a shape lasts. */
const TURN = 6.5
/** Between one dot and the next. */
const GRID = 20

/** A moment of the figure: where it is, and `k` of the way from one shape to another. */
interface Figure {
  x: number
  y: number
  r: number
  from: Float32Array
  to: Float32Array
  k: number
  /** How open its eyes are. */
  open: number
}
interface Painter {
  fit(scale: number): void
  draw(t: number, figure?: Figure): void
}

const canvas = document.querySelector<HTMLCanvasElement>('.dots')!
const face = document.querySelector('.face')
const ink = (el: Element) => getComputedStyle(el).color

/** With the graphics card. The numbers of the figure are those of `hand`. */
function card(): Painter | undefined {
  const gl = canvas.getContext('webgl', { failIfMajorPerformanceCaveat: true, powerPreference: 'low-power', antialias: false, depth: false })
  if (!gl) return
  const program = gl.createProgram()!
  for (const [type, code] of [
    [gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}'],
    [
      gl.FRAGMENT_SHADER,
      `precision highp float;
uniform vec2 size;uniform float dpr,t,k,open;uniform vec3 face,color,tint;uniform vec4 from[3],to[3];
float reach(vec4 ears[3],float a){float r=1.;for(int i=0;i<3;i++){float d=abs(mod(a-ears[i].x+9.42478,6.28319)-3.14159)/ears[i].y;if(d<1.)r+=ears[i].z*pow(1.-d,ears[i].w);}return r;}
void main(){
vec2 p=vec2(gl_FragCoord.x,size.y*dpr-gl_FragCoord.y)/dpr,c=(floor(p/20.)+.5)*20.,v=c-face.xy;vec3 paint=color;
float wave=sin(c.x*.012+c.y*.009-t*.9)*.5+.5,r=1.+wave*1.1,R=face.z,far=length(v);
if(far<R*2.){float a=atan(v.x,-v.y),edge=R*mix(reach(from,a),reach(to,a),k)-far;
if(edge>-20.&&length(vec2(abs(v.x)-.36*R,v.y/open))>R*.17){r+=min(1.,(edge+20.)/70.)*(5.+wave*2.);paint=tint;}}
float ink=clamp((r-distance(p,c))*dpr+.5,0.,1.);gl_FragColor=vec4(paint*ink,ink);}`,
    ],
  ] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, code)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const places = new Map<string, WebGLUniformLocation | null>()
  const at = (name: string) => places.get(name) ?? (places.set(name, gl.getUniformLocation(program, name)), places.get(name)!)
  const paint = (name: string, el: Element) => gl.uniform3fv(at(name), ink(el).match(/[\d.]+/g)!.slice(0, 3).map((n) => Number(n) / 255))
  canvas.classList.add('drawn')
  return {
    fit(scale) {
      canvas.width = canvas.clientWidth * scale
      canvas.height = canvas.clientHeight * scale
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(at('size'), canvas.clientWidth, canvas.height / scale)
      gl.uniform1f(at('dpr'), scale)
      paint('color', canvas)
      if (face) paint('tint', face)
    },
    draw(t, figure) {
      gl.uniform1f(at('t'), t)
      gl.uniform3f(at('face'), figure?.x ?? 0, figure?.y ?? 0, figure?.r ?? 0)
      if (figure) {
        gl.uniform1f(at('k'), figure.k)
        gl.uniform1f(at('open'), figure.open)
        gl.uniform4fv(at('from'), figure.from)
        gl.uniform4fv(at('to'), figure.to)
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
  }
}

/** Without it: a small canvas with the figure alone, over the still dots. */
function hand(): Painter {
  const own = Object.assign(document.createElement('canvas'), { className: 'figure', ariaHidden: 'true' })
  const pen = own.getContext('2d')!
  let scale = 1
  let color = ''
  canvas.classList.remove('drawn')
  canvas.after(own)
  const reach = (ears: Float32Array, a: number) => {
    let r = 1
    for (let i = 0; i < 12; i += 4) {
      const d = Math.abs(((a - ears[i]! + Math.PI * 3) % (Math.PI * 2)) - Math.PI) / ears[i + 1]!
      if (d < 1) r += ears[i + 2]! * (1 - d) ** ears[i + 3]!
    }
    return r
  }
  return {
    fit(to) {
      scale = to
      color = face ? ink(face) : ''
    },
    draw(t, figure) {
      own.hidden = !figure
      if (!figure) return
      const { x, y, r: R, from, to, k, open } = figure
      const [left, top] = [x - R * 1.6, y - R * 2].map((n) => Math.floor(n / GRID) * GRID) as [number, number]
      const [w, h] = [R * 3.2, R * 3.4].map((n) => Math.ceil(n / GRID + 1) * GRID) as [number, number]
      if (own.width !== w * scale || own.height !== h * scale) {
        Object.assign(own, { width: w * scale, height: h * scale })
        Object.assign(own.style, { width: `${w}px`, height: `${h}px` })
      }
      own.style.translate = `${left}px ${top}px`
      pen.setTransform(scale, 0, 0, scale, -left * scale, -top * scale)
      pen.clearRect(left, top, w, h)
      pen.fillStyle = color
      pen.beginPath()
      for (let cy = top + GRID / 2; cy < top + h; cy += GRID)
        for (let cx = left + GRID / 2; cx < left + w; cx += GRID) {
          const [dx, dy] = [cx - x, cy - y]
          const a = Math.atan2(dx, -dy)
          const edge = R * (reach(from, a) * (1 - k) + reach(to, a) * k) - Math.hypot(dx, dy)
          if (edge < -GRID || Math.hypot(Math.abs(dx) - 0.36 * R, dy / open) < R * 0.17) continue
          const wave = Math.sin(cx * 0.012 + cy * 0.009 - t * 0.9) * 0.5 + 0.5
          const r = 1 + wave * 1.1 + Math.min(1, (edge + GRID) / 70) * (5 + wave * 2)
          pen.moveTo(cx + r, cy)
          pen.arc(cx, cy, r, 0, 7)
        }
      pen.fill()
    },
  }
}

let painter = card() ?? hand()
let frame = 0
let last = 0
let t = 9
let top = 0
let [x, y, toX, toY] = [0, 0, 0, 0]

function figure(): Figure | undefined {
  const box = face?.getBoundingClientRect()
  if (!box || box.bottom < -box.height || box.top > innerHeight) return
  const n = Math.floor(t / TURN)
  const part = Math.min(1, Math.max(0, ((t % TURN) - 4.6) / 1.1))
  const k = part * part * (3 - 2 * part)
  const r = box.width / 2
  return {
    x: box.x + r + Math.sin(t * 0.4) * r * 0.08 - x * r * 0.2,
    y: box.y + r + Math.cos(t * 0.5) * r * 0.04 - y * r * 0.12,
    r,
    from: SHAPES[n % SHAPES.length]!,
    to: SHAPES[(n + 1) % SHAPES.length]!,
    k,
    // It blinks now and then, and closes its eyes to change.
    open: Math.max(0.1, Math.min(1, Math.abs((t % 4.4) - 0.12) * 9) * (1 - Math.sin(k * Math.PI))),
  }
}
const draw = () => painter.draw(t, figure())
function fit() {
  painter.fit(Math.min(2, devicePixelRatio))
  draw()
}
function step(now: number) {
  frame = requestAnimationFrame(step)
  // It moves slowly: half the frames are enough, except to go along with the page.
  if (now - last < 30 && scrollY === top) return
  t += Math.min(0.1, (now - last) / 1000)
  last = now
  top = scrollY
  x += (toX - x) * 0.1
  y += (toY - y) * 0.1
  draw()
}

addEventListener('pointermove', ({ clientX, clientY }) => ([toX, toY] = [clientX / innerWidth - 0.5, clientY / innerHeight - 0.5]), { passive: true })
// Still, it goes along with the page all the same.
addEventListener('scroll', () => moves() || draw(), { passive: true })
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => requestAnimationFrame(fit))
canvas.addEventListener('webglcontextlost', () => {
  painter = hand()
  fit()
})
new ResizeObserver(fit).observe(canvas)
changed(() => {
  cancelAnimationFrame(frame)
  if (moves()) frame = requestAnimationFrame(step)
  // Its place may still change while the page opens.
  else setTimeout(draw, 900)
})
