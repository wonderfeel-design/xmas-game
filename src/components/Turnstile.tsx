import { useEffect, useRef } from 'react'

// Cloudflare Turnstile CAPTCHA. Set VITE_TURNSTILE_SITE_KEY to enable it (and turn on the matching
// CAPTCHA provider in Supabase → Authentication → Bot and Abuse Protection).
export const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined

interface TurnstileApi { render: (el: HTMLElement, o: Record<string, unknown>) => string; remove: (id: string) => void }
declare global { interface Window { turnstile?: TurnstileApi } }

let scriptReady: Promise<void> | null = null
function loadScript() {
  scriptReady ??= new Promise<void>((res, rej) => {
    const s = document.createElement('script')
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    s.async = true; s.onload = () => res(); s.onerror = () => { scriptReady = null; rej(new Error('Could not load the CAPTCHA.')) }
    document.head.appendChild(s)
  })
  return scriptReady
}

export function Turnstile({ onToken, onError }: { onToken: (t: string) => void; onError: (m: string) => void }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let id: string | undefined, dead = false
    loadScript().then(() => {
      if (dead || !box.current || !window.turnstile) return
      id = window.turnstile.render(box.current, {
        sitekey: TURNSTILE_SITE_KEY, callback: onToken,
        'error-callback': () => onError('The CAPTCHA failed. Please try again.'),
      })
    }).catch(e => onError((e as Error).message))
    return () => { dead = true; if (id) window.turnstile?.remove(id) }
  }, [onToken, onError])
  return <div ref={box} className="turnstile" />
}
