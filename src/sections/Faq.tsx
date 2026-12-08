import { FAQ } from '../data/faq'
import { EVENT } from '../data/event'
import './Faq.css'

export default function Faq() {
  return (
    <section id="faq" className="faq section">
      <div className="wrap faq__grid">
        <div className="faq__side">
          <span className="eyebrow reveal">Track 05 · liner notes</span>
          <h2 className="section-title reveal">
            Frequently
            <br />
            asked, <em>probably.</em>
          </h2>
          <p className="section-lede reveal">
            Anything else? Slide into the <a href={`mailto:${EVENT.contactEmail}`}>inbox</a> and a real human will
            answer.
          </p>
          <div className="faq__cassette reveal" aria-hidden>
            <div className="faq__cassette-label">
              <span className="mono">SIDE B</span>
              <strong>FAQ MIX</strong>
            </div>
            <div className="faq__reels">
              <i />
              <i />
            </div>
          </div>
        </div>
        <div className="faq__list">
          {FAQ.map((f, i) => (
            <details key={f.q} className="faq__item reveal" style={{ ['--delay' as string]: `${i * 0.04}s` }}>
              <summary>
                <span className="faq__num mono">{String(i + 1).padStart(2, '0')}</span>
                <span className="faq__q">{f.q}</span>
                <span className="faq__icon" aria-hidden />
              </summary>
              <p className="faq__a">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
