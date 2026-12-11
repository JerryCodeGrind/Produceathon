import { FAQ } from '../data/faq'
import { EVENT } from '../data/event'
import './Faq.css'

export default function Faq({ flip }: { flip?: boolean }) {
  return (
    <section id="faq" className={`section stage ${flip ? 'stage--flip' : ''}`} data-station="orbs">
      <div className="wrap">
        <div className="stage__col">
          <span className="eyebrow reveal">07 · FAQ</span>
          <h2 className="section-title reveal">
            Good <em>questions.</em>
          </h2>
          <div className="stage__art" aria-hidden />
          <dl className="faq reveal">
            {FAQ.map((f) => (
              <div key={f.q}>
                <dt>{f.q}</dt>
                <dd>{f.a}</dd>
              </div>
            ))}
          </dl>
          <p className="faq__more reveal">
            Anything else?{' '}
            <a className="text-link" href={`mailto:${EVENT.contactEmail}`}>
              Email us
            </a>
            .
          </p>
        </div>
      </div>
    </section>
  )
}
