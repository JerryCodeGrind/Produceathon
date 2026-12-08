import Link from 'next/link'
import { EVENT } from '../data/event'
import Marquee from './Marquee'
import './Footer.css'

export default function Footer() {
  return (
    <footer className="footer">
      <Marquee items={['Make some noise', 'Produceathon', EVENT.city, 'Bring headphones', 'Bounce by Sunday']} speed={36} />
      <div className="wrap footer__inner">
        <div className="footer__big">
          <p className="footer__kicker mono">// outro</p>
          <h2>
            See you in
            <br />
            the <span className="footer__hl">studio.</span>
          </h2>
          <Link href="/apply" className="btn btn--primary">
            Get your producer pass <span className="arrow">→</span>
          </Link>
        </div>
        <div className="footer__cols">
          <div>
            <p className="footer__h mono">Pages</p>
            <Link href="/">Home</Link>
            <Link href="/#jam">Jam Room</Link>
            <Link href="/venue">Venue</Link>
            <Link href="/team">Team</Link>
            <Link href="/apply">Apply</Link>
          </div>
          <div>
            <p className="footer__h mono">Say hi</p>
            <a href={`mailto:${EVENT.contactEmail}`}>Email</a>
            <a href={EVENT.instagram} target="_blank" rel="noreferrer">
              Instagram
            </a>
            <a href={EVENT.discord} target="_blank" rel="noreferrer">
              Discord
            </a>
          </div>
          <div>
            <p className="footer__h mono">Credits</p>
            <p className="footer__credit">
              Produced in {EVENT.city}. Instruments sculpted in React Three Fiber, every sound synthesized live with
              Tone.js.
            </p>
          </div>
        </div>
      </div>
      <div className="footer__base wrap mono">
        <span>© {EVENT.edition} {EVENT.name}</span>
        <span>℗ all songs belong to the people who made them</span>
      </div>
    </footer>
  )
}
