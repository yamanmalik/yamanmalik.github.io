import { useEffect, useRef, useState } from 'react'
import { geoOrthographic, geoPath, geoContains, geoDistance } from 'd3-geo'
import { feature, mesh } from 'topojson-client'
import world from 'world-atlas/countries-110m.json'

const VISITED = '#ef6f6c'
const VISITED_HOVER = '#f2a26b'
const LAND = '#3b2862'
const BORDER = 'rgba(244, 236, 223, 0.28)'

// Country shapes are parsed once, when this module loads.
const COUNTRIES = feature(world, world.objects.countries).features
const BORDERS = mesh(world, world.objects.countries, (a, b) => a !== b)
const SPHERE = { type: 'Sphere' }

const easeOut = (k) => 1 - (1 - k) ** 3

// Spinning, draggable globe drawn on a 2D canvas (d3-geo orthographic projection).
// Countries in `places` are filled; clicking one calls onSelect.
export default function TravelGlobe({ places, onSelect, intro = false }) {
  const canvasRef = useRef(null)
  const tipRef = useRef(null)
  const onSelectRef = useRef(onSelect)
  const [ready, setReady] = useState(false)
  onSelectRef.current = onSelect

  useEffect(() => {
    const canvas = canvasRef.current
    const tip = tipRef.current
    const ctx = canvas.getContext('2d')
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const byId = new Map(places.map((p) => [p.id, p]))
    const visited = COUNTRIES.filter((f) => byId.has(f.id))
    const others = { type: 'FeatureCollection', features: COUNTRIES.filter((f) => !byId.has(f.id)) }
    const markers = places.filter((p) => p.lat != null)

    const projection = geoOrthographic().clipAngle(90).precision(0.6)
    const path = geoPath(projection, ctx)

    let size = 0
    let radius = 0
    let rotate = [20, -30] // centre on the North Atlantic
    let speed = reduceMotion ? 0 : 0.6 // degrees per 60fps frame
    let introStart = intro && !reduceMotion ? performance.now() : null
    let hovered = null
    let dragging = null
    let velocity = [0, 0]
    let resumeAt = 0
    let raf = 0
    let visible = true
    let last = performance.now()
    let dirty = true

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      size = canvas.clientWidth
      canvas.width = size * dpr
      canvas.height = size * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      radius = (size / 2) * 0.86
      dirty = true
    }

    const draw = (scaleK) => {
      const r = radius * scaleK
      const c = size / 2
      projection.translate([c, c]).scale(r).rotate(rotate)
      ctx.clearRect(0, 0, size, size)

      // Soft atmosphere glow
      const glow = ctx.createRadialGradient(c, c, r * 0.96, c, c, r * 1.16)
      glow.addColorStop(0, 'rgba(242, 162, 107, 0.28)')
      glow.addColorStop(1, 'rgba(242, 162, 107, 0)')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, size, size)

      // Ocean, lit from the upper left
      const ocean = ctx.createRadialGradient(c - r * 0.35, c - r * 0.4, r * 0.1, c, c, r)
      ocean.addColorStop(0, '#2b1a48')
      ocean.addColorStop(1, '#150b26')
      ctx.beginPath()
      path(SPHERE)
      ctx.fillStyle = ocean
      ctx.fill()

      ctx.beginPath()
      path(others)
      ctx.fillStyle = LAND
      ctx.fill()

      for (const f of visited) {
        ctx.beginPath()
        path(f)
        ctx.fillStyle = f === hovered ? VISITED_HOVER : VISITED
        ctx.fill()
      }

      ctx.beginPath()
      path(BORDERS)
      ctx.strokeStyle = BORDER
      ctx.lineWidth = 0.6
      ctx.stroke()

      // Dots for places too small to see (Vatican, Madeira)
      const centre = [-rotate[0], -rotate[1]]
      for (const m of markers) {
        if (geoDistance([m.lng, m.lat], centre) > Math.PI / 2 - 0.05) continue
        const [x, y] = projection([m.lng, m.lat])
        ctx.beginPath()
        ctx.arc(x, y, m === hovered ? 4.5 : 3.5, 0, Math.PI * 2)
        ctx.fillStyle = VISITED_HOVER
        ctx.fill()
        ctx.lineWidth = 1
        ctx.strokeStyle = 'rgba(18, 10, 31, 0.8)'
        ctx.stroke()
      }

      // Edge shading for depth
      const shade = ctx.createRadialGradient(c - r * 0.3, c - r * 0.35, r * 0.2, c, c, r)
      shade.addColorStop(0, 'rgba(255, 255, 255, 0.05)')
      shade.addColorStop(0.7, 'rgba(0, 0, 0, 0)')
      shade.addColorStop(1, 'rgba(8, 4, 16, 0.45)')
      ctx.beginPath()
      path(SPHERE)
      ctx.fillStyle = shade
      ctx.fill()
    }

    const frame = (now) => {
      raf = 0
      if (!visible) return
      const dt = Math.min((now - last) / 16.7, 4)
      last = now
      let scaleK = 1
      let animating = false

      if (introStart != null) {
        // Zoom in from far away with a fast spin that eases to a slow drift.
        const k = Math.min((now - introStart) / 2400, 1)
        scaleK = 0.55 + 0.45 * easeOut(Math.min(k * 1.3, 1))
        speed = 0.6 + 12 * (1 - easeOut(k))
        if (k >= 1) introStart = null
        animating = true
      }

      if (!dragging) {
        if (Math.abs(velocity[0]) + Math.abs(velocity[1]) > 0.01) {
          // Momentum after a flick
          rotate = [rotate[0] + velocity[0] * dt, Math.max(-80, Math.min(80, rotate[1] + velocity[1] * dt))]
          velocity = [velocity[0] * 0.93 ** dt, velocity[1] * 0.93 ** dt]
          animating = true
        } else if (!reduceMotion && now > resumeAt) {
          rotate = [rotate[0] + speed * dt, rotate[1]]
          animating = true
        }
      }

      if (animating || dirty) {
        draw(scaleK)
        dirty = false
      }
      if (animating || dragging) schedule()
    }

    const schedule = () => {
      if (!raf && visible) raf = requestAnimationFrame(frame)
    }

    // ----- Interaction -----
    const local = (e) => {
      const b = canvas.getBoundingClientRect()
      return [e.clientX - b.left, e.clientY - b.top]
    }

    const hitTest = ([x, y]) => {
      projection.translate([size / 2, size / 2]).scale(radius).rotate(rotate)
      const centre = [-rotate[0], -rotate[1]]
      for (const m of markers) {
        if (geoDistance([m.lng, m.lat], centre) > Math.PI / 2 - 0.05) continue
        const [mx, my] = projection([m.lng, m.lat])
        if ((mx - x) ** 2 + (my - y) ** 2 < 100) return { marker: m }
      }
      const dx = x - size / 2
      const dy = y - size / 2
      if (dx * dx + dy * dy > radius * radius) return null
      const ll = projection.invert([x, y])
      const f = ll && visited.find((v) => geoContains(v, ll))
      return f ? { feature: f } : null
    }

    const showTip = (hit, [x, y]) => {
      const place = hit && (hit.marker || byId.get(hit.feature.id))
      const next = hit ? hit.marker || hit.feature : null
      if (next !== hovered) {
        hovered = next
        dirty = true
        schedule()
      }
      canvas.style.cursor = place ? 'pointer' : 'grab'
      if (place) {
        tip.textContent = place.name
        tip.style.transform = `translate(${x + 14}px, ${y - 10}px)`
        tip.hidden = false
      } else tip.hidden = true
    }

    const onDown = (e) => {
      if (e.button !== 0) return
      canvas.setPointerCapture(e.pointerId)
      const p = local(e)
      dragging = { start: p, prev: p, t: performance.now(), moved: false }
      velocity = [0, 0]
      introStart = null
      speed = reduceMotion ? 0 : 0.6
      canvas.style.cursor = 'grabbing'
    }

    const onMove = (e) => {
      const p = local(e)
      if (!dragging) {
        if (e.pointerType === 'mouse') showTip(hitTest(p), p)
        return
      }
      const now = performance.now()
      const k = 70 / radius // degrees per pixel
      const dx = (p[0] - dragging.prev[0]) * k
      const dy = (p[1] - dragging.prev[1]) * k
      if (Math.hypot(p[0] - dragging.start[0], p[1] - dragging.start[1]) > 4) dragging.moved = true
      rotate = [rotate[0] + dx, Math.max(-80, Math.min(80, rotate[1] - dy))]
      const frames = Math.max((now - dragging.t) / 16.7, 0.5)
      velocity = [dx / frames, -dy / frames]
      dragging.prev = p
      dragging.t = now
      tip.hidden = true
      dirty = true
      schedule()
    }

    const onUp = (e) => {
      if (!dragging) return
      if (!dragging.moved) {
        const hit = hitTest(local(e))
        const place = hit && (hit.marker || byId.get(hit.feature.id))
        if (place) onSelectRef.current(place)
        velocity = [0, 0]
      }
      if (performance.now() - dragging.t > 80) velocity = [0, 0] // held still before letting go
      dragging = null
      resumeAt = performance.now() + 3000
      canvas.style.cursor = 'grab'
      schedule()
    }

    const onLeave = () => {
      tip.hidden = true
      if (hovered) {
        hovered = null
        dirty = true
        schedule()
      }
    }

    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointercancel', onUp)
    canvas.addEventListener('pointerleave', onLeave)

    // Only animate while the globe is on screen and the tab is visible.
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && !document.hidden
      last = performance.now()
      schedule()
    })
    io.observe(canvas)
    const onVis = () => {
      visible = !document.hidden
      last = performance.now()
      schedule()
    }
    document.addEventListener('visibilitychange', onVis)

    const ro = new ResizeObserver(() => {
      resize()
      schedule()
    })
    ro.observe(canvas)

    resize()
    draw(introStart != null ? 0.55 : 1)
    setReady(true)
    schedule()

    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
      canvas.removeEventListener('pointerleave', onLeave)
    }
  }, [places, intro])

  return (
    <div className={`globe ${ready ? 'globe--ready' : ''}`}>
      <div className="globe__mount">
        <canvas ref={canvasRef} className="globe__canvas" aria-label="Globe of the countries I have visited" role="img" />
        <div ref={tipRef} className="globe-tip globe__tip" hidden />
      </div>
      <p className="globe__hint">Drag to spin · tap a highlighted country for photos</p>
    </div>
  )
}
