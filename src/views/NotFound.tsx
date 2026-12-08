import Link from 'next/link'

export default function NotFound() {
  return (
    <section className="section stage nf" data-station="orbs">
      <div className="wrap">
        <div className="stage__col">
          <span className="eyebrow">404</span>
          <h1 className="section-title">
            Track <em>not found.</em>
          </h1>
          <div className="stage__art" aria-hidden />
          <ul className="notes">
            <li>This page skipped.</li>
            <li>Maybe it never made it out of the session.</li>
          </ul>
          <Link href="/" className="btn btn--primary nf__home">
            Back home <span className="arrow">→</span>
          </Link>
        </div>
      </div>
    </section>
  )
}
