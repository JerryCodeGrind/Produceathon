'use client'

import Hero from '../sections/Hero'
import About from '../sections/About'
import Schedule from '../sections/Schedule'
import Jam from '../sections/Jam'
import Prizes from '../sections/Prizes'
import Faq from '../sections/Faq'
import CallToAction from '../sections/CallToAction'
import Marquee from '../components/Marquee'

export default function Home() {
  return (
    <>
      <Hero />
      <Marquee items={['Producers', 'Vocalists', 'Beatmakers', 'Songwriters', 'Rappers', 'DJs', 'The musically curious']} />
      <About />
      <Schedule />
      <Jam />
      <Prizes />
      <Faq />
      <CallToAction />
    </>
  )
}
