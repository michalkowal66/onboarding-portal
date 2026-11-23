import { useEffect, useState } from 'react'

/**
 * Odliczanie do terminu z serwera. Różnica zegarów klienta i serwera jest korygowana
 * na podstawie `serverNow`, więc źle ustawiony zegar komputera nie wydłuża testu.
 */
export function useCountdown(expiresAt: string | null, serverNow: string): number | null {
  const [offsetMs] = useState(() => new Date(serverNow).getTime() - Date.now())
  const deadline = expiresAt ? new Date(expiresAt).getTime() : null
  const compute = () => (deadline === null ? null : Math.max(0, Math.ceil((deadline - (Date.now() + offsetMs)) / 1000)))
  const [remaining, setRemaining] = useState(compute)

  useEffect(() => {
    if (deadline === null) return
    const id = setInterval(() => setRemaining(Math.max(0, Math.ceil((deadline - (Date.now() + offsetMs)) / 1000))), 1000)
    return () => clearInterval(id)
  }, [deadline, offsetMs])

  return remaining
}

export function formatRemaining(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${String(s).padStart(2, '0')}`
}
