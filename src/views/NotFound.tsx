'use client'

import Link from 'next/link'
import { audio } from '../audio'

export default function NotFound() {
  return (
    <div className="nf" data-station="orbs">
      <button className="nf__disc" onClick={() => audio.play('zap')} aria-label="Scratch the record">
        <span>404</span>
      </button>
      <h1>
        Track <em>not found.</em>
      </h1>
      <p>This page skipped. Maybe it never made it out of the session.</p>
      <Link href="/" className="btn btn--primary">
        Back to side A <span className="arrow">→</span>
      </Link>
    </div>
  )
}
