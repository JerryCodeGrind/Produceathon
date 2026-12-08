import { FAQ } from '../data/faq'
import { EVENT } from '../data/event'
import './Faq.css'

export default function Faq() {
  return (
    <section id="faq" className="faq section stage" data-station="orbs">
      <div className="wrap faq__grid">
        <div className="faq__side">
          <span className="eyebrow reveal">07 · FAQ</span>
          <h2 className="section-title reveal">
            Good <em>questions.</em>
          </h2>
          <p className="section-lede reveal">
            Anything else? <a href={`mailto:${EVENT.contactEmail}`}>Email us</a> and a real person will answer.
          </p>
        </div>
        <div className="faq__list glass">
          {FAQ.map((f, i) => (
            <details key={f.q} className="faq__item reveal" style={{ ['--delay' as string]: `${i * 0.04}s` }}>
              <summary>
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
