import { useCallback, useEffect, useState } from 'react'
import useReveal from '../hooks/useReveal'
import TravelGlobe from './TravelGlobe'
import { PLACES, CONTINENT_TOTALS, WORLD_TOTAL, photoUrl } from '../data/travel'

// Madeira is part of Portugal, so it is listed but not counted as a country.
const COUNTRIES = PLACES.filter((p) => !p.partOf)
const CONTINENTS = Object.entries(
  PLACES.reduce((acc, p) => {
    ;(acc[p.continent] ||= []).push(p)
    return acc
  }, {}),
).sort((a, b) => b[1].length - a[1].length)

function Gallery({ place, onClose }) {
  const [i, setI] = useState(0)
  const n = place.photos.length
  const go = useCallback((d) => setI((x) => (x + d + n) % n), [n])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [go, onClose])

  return (
    <div className="gallery" role="dialog" aria-modal="true" aria-label={`${place.name} photos`} onClick={onClose}>
      <div className="gallery__panel" onClick={(e) => e.stopPropagation()}>
        <div className="gallery__head">
          <h3>
            <span aria-hidden="true">{place.flag}</span> {place.name}
            {place.partOf && <span className="gallery__sub">{place.partOf}</span>}
          </h3>
          <button className="gallery__close" onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="gallery__stage">
          <img key={place.photos[i]} src={photoUrl(place.photos[i])} alt={`${place.name} photo ${i + 1}`} />
          {n > 1 && (
            <>
              <button className="gallery__nav gallery__nav--prev" onClick={() => go(-1)} aria-label="Previous photo">‹</button>
              <button className="gallery__nav gallery__nav--next" onClick={() => go(1)} aria-label="Next photo">›</button>
            </>
          )}
        </div>
        {n > 1 && (
          <div className="gallery__dots">
            {place.photos.map((p, j) => (
              <button key={p} className={j === i ? 'is-active' : ''} onClick={() => setI(j)} aria-label={`Photo ${j + 1}`} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default function Travel() {
  const ref = useReveal()
  const [selected, setSelected] = useState(null)
  const close = useCallback(() => setSelected(null), [])
  const pct = Math.round((COUNTRIES.length / WORLD_TOTAL) * 100)

  return (
    <main id="travel" className="travel">
      <div className="wrap">
        <header className="travel__hero">
          <p className="eyebrow">Travel</p>
          <h1>To travel is to live.</h1>
          <p>
            I love experiencing new places and cultures on our beautiful planet. Check out the globe below to see
            all the countries I have had the privilege of experiencing.
          </p>
        </header>

        <TravelGlobe places={PLACES} onSelect={setSelected} intro />

        <div className="reveal" ref={ref}>
          <div className="travel__totals">
            <div><strong>{COUNTRIES.length}</strong><span>countries</span></div>
            <div><strong>{CONTINENTS.length}</strong><span>continents</span></div>
            <div><strong>{pct}%</strong><span>of the world</span></div>
          </div>

          <div className="travel__continents">
            {CONTINENTS.map(([name, list]) => {
              const count = list.filter((p) => !p.partOf).length
              const total = CONTINENT_TOTALS[name]
              return (
                <div className="continent" key={name}>
                  <div className="continent__head">
                    <h3>{name}</h3>
                    <span>{count} of {total}</span>
                  </div>
                  <div className="continent__bar">
                    <span style={{ width: `${(count / total) * 100}%` }} />
                  </div>
                  <ul className="continent__list">
                    {list.map((p) => (
                      <li key={p.id}>
                        <button onClick={() => setSelected(p)}>
                          <span aria-hidden="true">{p.flag}</span> {p.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {selected && <Gallery place={selected} onClose={close} />}
    </main>
  )
}
