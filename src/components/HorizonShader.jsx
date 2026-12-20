import { useEffect, useRef } from 'react'

const VERT = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`

const FRAG = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 outColor;

uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_pointer;
uniform float u_pointerActive;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec2 uv = v_uv;
  vec2 aspect = vec2(u_res.x / max(u_res.y, 1.0), 1.0);
  vec2 d = (uv - u_pointer) * aspect;
  float lens = exp(-dot(d, d) * 7.0) * 0.36 * u_pointerActive;
  vec2 warped = uv - d * lens;

  float t = u_time * 0.42;
  float w1 = sin(warped.x * 3.1 + t) * 0.14;
  float w2 = sin(warped.x * 5.7 - t * 1.25 + 1.4) * 0.07;
  float w3 = cos(warped.x * 2.1 + t * 0.7 - 0.6) * 0.11;
  float w4 = sin(warped.x * 8.4 + t * 0.9) * 0.035;

  float horizonY = 0.48 + w1 + w2 + w3 + w4;
  float dist = abs(warped.y - horizonY);

  float bandCore = exp(-dist * 5.2);
  float bandHalo = exp(-dist * 2.1);

  vec3 c1 = vec3(0.639, 0.267, 0.314);
  vec3 c2 = vec3(0.0, 0.0, 0.0);
  vec3 c3 = vec3(0.773, 0.545, 0.565);

  float crest = smoothstep(0.15, 0.95, bandCore);
  vec3 col = mix(c2, c1, bandHalo * 0.58);
  col = mix(col, c3, crest * 0.44);
  col += c3 * lens * 0.55;

  float grain = (hash(gl_FragCoord.xy + fract(u_time)) - 0.5) * 0.085;
  col = max(col + grain * (bandHalo + 0.15), 0.0);

  outColor = vec4(col, 1.0);
}`

export function HorizonShader() {
  const wrapRef = useRef(null)
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return

    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      powerPreference: 'low-power',
    })
    if (!gl) return

    const compile = (type, src) => {
      const sh = gl.createShader(type)
      gl.shaderSource(sh, src)
      gl.compileShader(sh)
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh)
        return null
      }
      return sh
    }

    const vs = compile(gl.VERTEX_SHADER, VERT)
    const fs = compile(gl.FRAGMENT_SHADER, FRAG)
    if (!vs || !fs) return

    const prog = gl.createProgram()
    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    )

    const posLoc = gl.getAttribLocation(prog, 'a_pos')
    const uRes = gl.getUniformLocation(prog, 'u_res')
    const uTime = gl.getUniformLocation(prog, 'u_time')
    const uPointer = gl.getUniformLocation(prog, 'u_pointer')
    const uPointerActive = gl.getUniformLocation(prog, 'u_pointerActive')

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let rafId = 0
    let visible = true
    let lastTs = 0
    let elapsed = 0
    let targetX = 0.5
    let targetY = 0.5
    let curX = 0.5
    let curY = 0.5
    let targetActive = 0
    let curActive = 0
    let pendingW = 0
    let pendingH = 0

    const syncPendingSize = () => {
      const rect = wrap.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25)
      pendingW = Math.max(1, Math.floor(rect.width * dpr))
      pendingH = Math.max(1, Math.floor(rect.height * dpr))
    }

    const applySizeIfNeeded = () => {
      if (pendingW > 0 && pendingH > 0 && (canvas.width !== pendingW || canvas.height !== pendingH)) {
        canvas.width = pendingW
        canvas.height = pendingH
        gl.viewport(0, 0, pendingW, pendingH)
      }
    }

    const drawFrame = () => {
      applySizeIfNeeded()
      gl.useProgram(prog)
      gl.bindBuffer(gl.ARRAY_BUFFER, buf)
      gl.enableVertexAttribArray(posLoc)
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0)
      gl.uniform2f(uRes, canvas.width, canvas.height)
      gl.uniform1f(uTime, elapsed)
      gl.uniform2f(uPointer, curX, curY)
      gl.uniform1f(uPointerActive, reduced ? 0 : curActive)
      gl.drawArrays(gl.TRIANGLES, 0, 6)
    }

    const resize = () => {
      syncPendingSize()
      if (reduced || !visible) {
        drawFrame()
      }
    }

    const onPointerMove = (e) => {
      const rect = wrap.getBoundingClientRect()
      if (e.clientY < rect.top - 120 || e.clientY > rect.bottom + 120) {
        targetActive = 0
        return
      }
      targetX = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(rect.width, 1)))
      targetY = Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / Math.max(rect.height, 1)))
      targetActive = 1
    }

    const onPointerLeave = () => {
      targetActive = 0
    }

    const render = (ts) => {
      if (!visible) {
        rafId = 0
        return
      }
      const dt = lastTs ? Math.min(64, ts - lastTs) : 16
      lastTs = ts
      if (!reduced) elapsed += dt * 0.001

      const damp = 1 - Math.exp(-dt * 0.006)
      curX += (targetX - curX) * damp
      curY += (targetY - curY) * damp
      curActive += (targetActive - curActive) * damp

      drawFrame()

      if (!reduced) rafId = requestAnimationFrame(render)
    }

    syncPendingSize()
    drawFrame()
    if (!reduced) {
      rafId = requestAnimationFrame(render)
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        if (visible && !reduced && !rafId) {
          lastTs = 0
          rafId = requestAnimationFrame(render)
        }
      },
      { rootMargin: '120px' }
    )
    io.observe(wrap)

    const ro = new ResizeObserver(resize)
    ro.observe(wrap)

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerleave', onPointerLeave, { passive: true })

    return () => {
      cancelAnimationFrame(rafId)
      io.disconnect()
      ro.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerleave', onPointerLeave)
      gl.deleteBuffer(buf)
      gl.deleteProgram(prog)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
    }
  }, [])

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden opacity-75"
      style={{
        background:
          'radial-gradient(ellipse 75% 45% at 50% 52%, rgba(163,68,80,0.22) 0%, rgba(197,139,144,0.08) 40%, transparent 78%)',
        maskImage:
          'linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)',
        WebkitMaskImage:
          'linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)',
      }}
    >
      <canvas ref={canvasRef} className="h-full w-full block" />
    </div>
  )
}
