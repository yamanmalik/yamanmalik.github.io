import { useEffect, useRef, useState } from 'react'

const VISITED = '#ef6f6c'
const VISITED_HOVER = '#f2a26b'
const LAND = '#3b2862'
const BORDER = 'rgba(244, 236, 223, 0.28)'
const OCEAN = '#1d1233'

// Spinning, draggable globe. Countries in `places` are filled; clicking one calls onSelect.
export default function TravelGlobe({ places, onSelect, intro = false }) {
  const mountRef = useRef(null)
  const onSelectRef = useRef(onSelect)
  const [ready, setReady] = useState(false)
  onSelectRef.current = onSelect

  useEffect(() => {
    const el = mountRef.current
    let globe
    let resizeObs
    let resumeTimer
    let cancelled = false

    const start = async () => {
      const [{ default: Globe }, { feature }, world] = await Promise.all([
        import('globe.gl'),
        import('topojson-client'),
        import('world-atlas/countries-50m.json'),
      ])
      if (cancelled) return

      const byId = new Map(places.map((p) => [p.id, p]))
      const countries = feature(world.default ?? world, (world.default ?? world).objects.countries).features
      const markers = places.filter((p) => p.lat != null)
      let hovered = null

      globe = new Globe(el, { animateIn: true })
        .width(el.clientWidth)
        .height(el.clientWidth)
        .backgroundColor('rgba(0,0,0,0)')
        .showAtmosphere(true)
        .atmosphereColor('#f2a26b')
        .atmosphereAltitude(0.12)
        .showGraticules(false)
        .polygonsData(countries)
        .polygonCapColor((d) => (byId.has(d.id) ? (d === hovered ? VISITED_HOVER : VISITED) : LAND))
        .polygonSideColor(() => 'rgba(0,0,0,0)')
        .polygonStrokeColor(() => BORDER)
        .polygonAltitude((d) => (byId.has(d.id) ? (d === hovered ? 0.02 : 0.012) : 0.004))
        .polygonsTransitionDuration(200)
        .polygonLabel((d) => (byId.has(d.id) ? `<div class="globe-tip">${byId.get(d.id).name}</div>` : ''))
        .onPolygonHover((d) => {
          hovered = d && byId.has(d.id) ? d : null
          el.style.cursor = hovered ? 'pointer' : 'grab'
          globe.polygonCapColor(globe.polygonCapColor()).polygonAltitude(globe.polygonAltitude())
        })
        .onPolygonClick((d) => byId.has(d.id) && onSelectRef.current(byId.get(d.id)))
        // Tiny places (Vatican, Madeira) get a dot so they can be seen and clicked.
        .pointsData(markers)
        .pointColor(() => VISITED_HOVER)
        .pointAltitude(0.02)
        .pointRadius(0.45)
        .pointLabel((p) => `<div class="globe-tip">${p.name}</div>`)
        .onPointClick((p) => onSelectRef.current(p))
        .pointOfView({ lat: 38, lng: -20, altitude: intro ? 4.5 : 1.75 })

      globe.globeMaterial().color.set(OCEAN)
      globe.renderer().setPixelRatio(Math.min(window.devicePixelRatio, 2))

      const controls = globe.controls()
      controls.autoRotate = true
      controls.autoRotateSpeed = 0.6
      if (intro) {
        // Arrive with a fast spin that eases down to a slow drift.
        globe.pointOfView({ lat: 30, altitude: 1.75 }, 2200)
        const t0 = performance.now()
        const ease = (now) => {
          const k = Math.min((now - t0) / 2600, 1)
          if (controls.autoRotate) controls.autoRotateSpeed = 0.6 + 14 * (1 - k) ** 3
          if (k < 1 && !cancelled) requestAnimationFrame(ease)
        }
        requestAnimationFrame(ease)
      }
      controls.enableZoom = false
      controls.enablePan = false
      controls.addEventListener('start', () => {
        controls.autoRotate = false
        clearTimeout(resumeTimer)
      })
      controls.addEventListener('end', () => {
        resumeTimer = setTimeout(() => (controls.autoRotate = true), 4000)
      })

      const fit = () => {
        const w = el.clientWidth
        globe.width(w).height(w)
      }
      fit()
      resizeObs = new ResizeObserver(fit)
      resizeObs.observe(el)
      setReady(true)
    }

    // Load the globe only when the section gets close to the viewport.
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          io.disconnect()
          start()
        }
      },
      { rootMargin: '400px' },
    )
    io.observe(el)

    return () => {
      cancelled = true
      io.disconnect()
      clearTimeout(resumeTimer)
      resizeObs?.disconnect()
      globe?._destructor?.()
      el.innerHTML = ''
    }
  }, [places, intro])

  return (
    <div className={`globe ${ready ? 'globe--ready' : ''}`}>
      <div className="globe__mount" ref={mountRef} />
      <p className="globe__hint">Drag to spin · tap a highlighted country for photos</p>
    </div>
  )
}
