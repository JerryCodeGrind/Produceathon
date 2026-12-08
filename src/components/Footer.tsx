import Link from 'next/link'
import { EVENT } from '../data/event'
import './Footer.css'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <h2 className="footer__big">
          See you in the <em>studio.</em>
        </h2>
        <p className="footer__when">
          {EVENT.dateLabel} · {EVENT.city}
        </p>
        <Link href="/apply" className="btn btn--primary">
          Apply <span className="arrow">→</span>
        </Link>
        <p className="footer__links">
          <a href={`mailto:${EVENT.contactEmail}`}>Email</a>
          <a href={EVENT.instagram} target="_blank" rel="noreferrer">
            Instagram
          </a>
          <a href={EVENT.discord} target="_blank" rel="noreferrer">
            Discord
          </a>
          <span>
            © {EVENT.edition} {EVENT.name}
          </span>
        </p>
      </div>
    </footer>
  )
}
