import Link from 'next/link'
import { EVENT } from '../data/event'
import './Footer.css'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer__inner">
        <div className="footer__big">
          <h2>
            See you in the <em>studio.</em>
          </h2>
          <p className="footer__when mono">
            {EVENT.dateLabel} · {EVENT.city}
          </p>
          <Link href="/apply" className="btn btn--primary">
            Apply <span className="arrow">→</span>
          </Link>
        </div>
        <div className="footer__cols">
          <div>
            <p className="footer__h mono">Pages</p>
            <Link href="/#about">About</Link>
            <Link href="/#schedule">Schedule</Link>
            <Link href="/#listen">Listen</Link>
            <Link href="/#prizes">Prizes</Link>
            <Link href="/#venue">Venue</Link>
            <Link href="/#team">Team</Link>
            <Link href="/#faq">FAQ</Link>
            <Link href="/apply">Apply</Link>
          </div>
          <div>
            <p className="footer__h mono">Contact</p>
            <a href={`mailto:${EVENT.contactEmail}`}>Email</a>
            <a href={EVENT.instagram} target="_blank" rel="noreferrer">
              Instagram
            </a>
            <a href={EVENT.discord} target="_blank" rel="noreferrer">
              Discord
            </a>
          </div>
        </div>
      </div>
      <div className="footer__base wrap mono">
        <span>
          © {EVENT.edition} {EVENT.name}
        </span>
        <span>Every sound on this site is synthesized live in your browser.</span>
      </div>
    </footer>
  )
}
