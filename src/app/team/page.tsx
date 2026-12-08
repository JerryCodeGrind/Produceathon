import type { Metadata } from 'next'
import Team from '../../views/Team'

export const metadata: Metadata = { title: 'Meet the team' }

export default function Page() {
  return <Team />
}
