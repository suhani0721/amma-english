// A tiny page switcher using the part of the address after "#".
// "#/check" -> "/check". No server setup needed on Vercel.

import { useEffect, useState } from 'react'

const current = () => window.location.hash.slice(1) || '/'

export function useRoute() {
  const [route, setRoute] = useState(current)
  useEffect(() => {
    const onChange = () => {
      setRoute(current())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}

export const go = (path) => {
  window.location.hash = path
}
