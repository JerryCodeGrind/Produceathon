import { Link } from 'react-router-dom'
import { audio } from '../audio'
import './NotFound.css'

export default function NotFound() {
  return (
    <div className="nf">
      <button className="nf__disc" onClick={() => audio.play('zap')} aria-label="Scratch the record">
        <span>404</span>
      </button>
      <h1>Track not found.</h1>
      <p>This page skipped. Maybe it never made it out of the session.</p>
      <Link to="/" className="btn btn--primary">
        Back to side A <span className="arrow">→</span>
      </Link>
    </div>
  )
}
