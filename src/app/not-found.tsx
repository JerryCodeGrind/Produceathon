import type { Metadata } from 'next'
import NotFound from '../views/NotFound'

export const metadata: Metadata = { title: 'Track not found' }

export default function Page() {
  return <NotFound />
}
