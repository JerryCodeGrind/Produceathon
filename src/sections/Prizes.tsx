import { CATEGORIES } from '../data/prizes'
import './Prizes.css'

/** Six categories in a quiet grid. Hovering one pushes its fader up. */
export default function Prizes() {
  return (
    <section id="prizes" className="prizes section">
      <div className="wrap">
        <span className="eyebrow reveal">04 · Categories</span>
        <h2 className="section-title reveal">
          Six ways to <em>win.</em>
        </h2>
        <p className="section-lede reveal">Every song is eligible for every category, so make the thing you want to make.</p>

        <ol className="prizes__grid">
          {CATEGORIES.map((c, i) => (
            <li
              key={c.name}
              className="prize reveal"
              style={{ ['--delay' as string]: `${(i % 3) * 0.06}s` }}
            >
              <span className="prize__num mono">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="prize__name">{c.name}</h3>
              <p className="prize__desc">{c.desc}</p>
              <p className="prize__award mono">{c.prize}</p>
              <span className="prize__fader" aria-hidden />
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
