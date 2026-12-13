import { useEffect, useState } from 'react'

/** Elapsed time since `startedAt` (performance clock). Stops updating, and so freezes, when `running` is false. */
export function Timer({ startedAt, running }: { startedAt: number; running: boolean }) {
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => setElapsed(performance.now() - startedAt), 250)
    return () => window.clearInterval(id)
  }, [running, startedAt])
  const total = Math.floor(elapsed / 1000)
  return (
    <span className="timer">
      {Math.floor(total / 60)}:{(total % 60).toString().padStart(2, '0')}
    </span>
  )
}
