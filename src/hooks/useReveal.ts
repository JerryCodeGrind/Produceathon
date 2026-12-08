import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

/** Adds `.is-in` to every `.reveal` element as it scrolls into view. */
export function useReveal() {
  const pathname = usePathname()
  useEffect(() => {
    // remember what has been revealed: React rewrites className when a prop
    // changes (e.g. `is-spinning`), which would otherwise hide it again
    const seen = new WeakSet<Element>()
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            seen.add(e.target)
            e.target.classList.add('is-in')
            io.unobserve(e.target)
          }
        }),
      { rootMargin: '0px 0px -8% 0px' },
    )
    const scan = () =>
      document.querySelectorAll('.reveal:not(.is-in)').forEach((el) => {
        if (seen.has(el)) el.classList.add('is-in')
        else io.observe(el)
      })
    scan()
    const mo = new MutationObserver(scan)
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] })
    return () => {
      io.disconnect()
      mo.disconnect()
    }
  }, [pathname])
}
