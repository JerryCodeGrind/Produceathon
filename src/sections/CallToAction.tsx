import { Link } from 'react-router-dom'
import { EVENT } from '../data/event'
import './CallToAction.css'

export default function CallToAction() {
  return (
    <section className="cta">
      <div className="wrap cta__inner">
        <div className="cta__disc" aria-hidden>
          <span />
        </div>
        <div className="cta__copy">
          <p className="mono cta__kicker">// applications are open</p>
          <h2>
            The room isn't infinite.
            <br />
            Your ideas are.
          </h2>
          <p className="cta__sub">
            {EVENT.dateLabel} · {EVENT.venue.name}. Make your producer pass, then fill out the 3-minute application.
          </p>
          <div className="cta__btns">
            <Link to="/apply" className="btn btn--ink">
              Get your pass <span className="arrow">→</span>
            </Link>
            <Link to="/venue" className="btn">
              See the venue
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
