import { useEffect, useRef, useState } from 'react'

/** True while the element is within `margin` of the viewport. */
export function useInView<T extends Element>(margin = '200px', once = false) {
  const ref = useRef<T>(null)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting)
        if (entry.isIntersecting && once) io.disconnect()
      },
      { rootMargin: margin },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [margin, once])
  return [ref, inView] as const
}
