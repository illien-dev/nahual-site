/**
 * The dots behind every page. Where there is a `.face` they grow into the moon of the logo, which turns into one animal
 * after another. The graphics card draws them; without one, `site.css` leaves them still.
 */
import { changed, moves } from './motion.ts'

/** The ears of each shape: angle, half width, height, and how pointed they are. */
const SHAPES = [
  [],
  [-0.66, 0.36, 0.5, 1, 0.66, 0.36, 0.5, 1],
  [-0.3, 0.2, 1.05, 0.45, 0.3, 0.2, 1.05, 0.45],
  [-0.72, 0.34, 0.2, 1, 0.72, 0.34, 0.2, 1, 3.1416, 0.5, 0.1, 1],
  [-0.7, 0.44, 0.72, 1, 0.7, 0.44, 0.72, 1, 3.1416, 0.9, 0.3, 1],
  [-0.8, 0.33, 0.24, 0.4, 0.8, 0.33, 0.24, 0.4],
].map((ears) => new Float32Array(12).fill(1).map((_, i) => ears[i] ?? (i % 4 === 2 ? 0 : 1)))
/** Seconds that a shape lasts. */
const TURN = 6.5

const DRAW = `precision highp float;
uniform vec2 size;uniform float dpr,t,k,open;uniform vec3 face,color;uniform vec4 from[3],to[3];
float reach(vec4 ears[3],float a){float r=1.;for(int i=0;i<3;i++){float d=abs(mod(a-ears[i].x+9.42478,6.28319)-3.14159)/ears[i].y;if(d<1.)r+=ears[i].z*pow(1.-d,ears[i].w);}return r;}
void main(){
vec2 p=vec2(gl_FragCoord.x,size.y*dpr-gl_FragCoord.y)/dpr,c=(floor(p/20.)+.5)*20.,v=c-face.xy;
float wave=sin(c.x*.012+c.y*.009-t*.9)*.5+.5,r=1.+wave*1.1,R=face.z,far=length(v);
if(far<R*2.2){float a=atan(v.x,-v.y),edge=R*mix(reach(from,a),reach(to,a),k)-far;
r+=clamp((edge+20.)/70.,0.,1.)*(5.+wave*2.);
if(length(vec2(abs(v.x)-.36*R,(v.y+4.)/open))<R*.16)r=1.;}
float ink=clamp((r-distance(p,c))*dpr+.5,0.,1.);gl_FragColor=vec4(color*ink,ink);}`

const canvas = document.querySelector<HTMLCanvasElement>('.dots')!
const face = document.querySelector('.face')
const gl = canvas.getContext('webgl', { failIfMajorPerformanceCaveat: true, powerPreference: 'low-power', antialias: false, depth: false })
if (gl) start(gl)

function start(gl: WebGLRenderingContext) {
  const program = gl.createProgram()!
  for (const [type, code] of [[gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}'], [gl.FRAGMENT_SHADER, DRAW]] as const) {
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
  const at = (name: string) => gl.getUniformLocation(program, name)
  const [size, dpr, time, turn, open, place, color, from, to] = ['size', 'dpr', 't', 'k', 'open', 'face', 'color', 'from', 'to'].map(at)

  let frame = 0
  let last = 0
  let t = 9
  let top = 0
  let [x, y, toX, toY] = [0, 0, 0, 0]

  function fit() {
    const scale = Math.min(2, devicePixelRatio)
    const { clientWidth: w, clientHeight: h } = canvas
    canvas.width = w * scale
    canvas.height = h * scale
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(size!, w, canvas.height / scale)
    gl.uniform1f(dpr!, scale)
    gl.uniform3fv(color!, getComputedStyle(canvas).color.match(/[\d.]+/g)!.slice(0, 3).map((n) => Number(n) / 255))
    draw()
  }
  function draw() {
    const n = Math.floor(t / TURN)
    const part = Math.min(1, Math.max(0, ((t % TURN) - 4.6) / 1.1))
    const k = part * part * (3 - 2 * part)
    // It blinks now and then, and closes its eyes to change.
    const eyes = Math.min(1, Math.abs((t % 4.4) - 0.12) * 9) * (1 - Math.sin(k * Math.PI))
    const box = face?.getBoundingClientRect()
    gl.uniform1f(time!, t)
    gl.uniform1f(turn!, k)
    gl.uniform1f(open!, Math.max(0.1, eyes))
    gl.uniform4fv(from!, SHAPES[n % SHAPES.length]!)
    gl.uniform4fv(to!, SHAPES[(n + 1) % SHAPES.length]!)
    if (box) gl.uniform3f(place!, box.x + box.width / 2 + Math.sin(t * 0.2) * 40 - x * 50, box.y + box.height / 2 + Math.cos(t * 0.23) * 20 - y * 40, box.width / 2)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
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
  function run() {
    cancelAnimationFrame(frame)
    if (moves()) frame = requestAnimationFrame(step)
  }

  addEventListener('pointermove', ({ clientX, clientY }) => ([toX, toY] = [clientX / innerWidth - 0.5, clientY / innerHeight - 0.5]), { passive: true })
  // Still, it goes along with the page all the same.
  addEventListener('scroll', () => moves() || draw(), { passive: true })
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => requestAnimationFrame(fit))
  canvas.addEventListener('webglcontextlost', () => (cancelAnimationFrame(frame), canvas.classList.remove('drawn')))
  new ResizeObserver(fit).observe(canvas)
  canvas.classList.add('drawn')
  changed(run)
}
