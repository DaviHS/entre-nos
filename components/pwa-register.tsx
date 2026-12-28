'use client'

import { useEffect } from 'react'

export function PwaRegister() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return

    const register = () => {
      const env = process.env.NODE_ENV === 'production' ? 'production' : 'development'
      navigator.serviceWorker.register(`/sw.js?env=${env}`, { scope: '/' }).catch((error) => {
        console.log('[v0] Falha ao registrar o service worker:', error)
      })
    }

    if (document.readyState === 'complete') register()
    else window.addEventListener('load', register, { once: true })
  }, [])

  return null
}
