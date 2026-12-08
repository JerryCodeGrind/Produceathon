import type { Metadata } from 'next'
import Venue from '../../views/Venue'

export const metadata: Metadata = { title: 'The venue' }

export default function Page() {
  return <Venue />
}
