import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { EVENT } from '../data/event'
import { ME } from '../data/team'
import './Footer.css'

export default function Footer() {
  const onApply = usePathname() === '/apply'
  const social = [
    { label: 'Instagram', url: EVENT.instagram },
    { label: 'Discord', url: EVENT.discord },
  ].filter((s) => s.url)

  return (
    <footer className="footer">
      <div className="wrap">
        <h2 className="footer__big">
          See you in the <em>studio.</em>
        </h2>
        <p className="footer__when">
          {EVENT.dateLabel} · {EVENT.city}
        </p>
        {!onApply && (
          <Link href="/apply" className="btn btn--primary">
            Apply <span className="arrow">→</span>
          </Link>
        )}
        <p className="footer__links">
          <a href={`mailto:${EVENT.contactEmail}`}>Email</a>
          {social.map((s) => (
            <a key={s.label} href={s.url} target="_blank" rel="noreferrer">
              {s.label}
            </a>
          ))}
          <Link href="/#team">
            Made by {ME.first} in {EVENT.city}
          </Link>
          <span>
            © {EVENT.edition} {EVENT.name}
          </span>
        </p>
      </div>
    </footer>
  )
}
