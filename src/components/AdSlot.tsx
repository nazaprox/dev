import { useEffect } from 'react'

const CLIENT = import.meta.env.VITE_ADSENSE_CLIENT as string | undefined
const SLOT = import.meta.env.VITE_ADSENSE_SLOT as string | undefined

// N'affiche rien tant que les deux variables AdSense ne sont pas configurées.
export default function AdSlot() {
  useEffect(() => {
    if (!CLIENT || !SLOT) return
    if (!document.getElementById('adsense')) {
      const script = document.createElement('script')
      script.id = 'adsense'
      script.async = true
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${CLIENT}`
      script.crossOrigin = 'anonymous'
      document.head.appendChild(script)
    }
    const w = window as unknown as { adsbygoogle?: object[] }
    ;(w.adsbygoogle = w.adsbygoogle || []).push({})
  }, [])

  if (!CLIENT || !SLOT) return null
  return (
    <ins className="adsbygoogle block min-h-24" data-ad-client={CLIENT} data-ad-slot={SLOT} data-ad-format="auto" />
  )
}
