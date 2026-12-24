import { useEffect, useState } from 'react'
import { errorMessage } from './ui'

export function useResource<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [state, setState] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: true })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setState((previous) => ({ data: previous.data, loading: true }))
    load(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setState({ data, loading: false })
      },
      (error) => {
        if (!controller.signal.aborted) setState({ error: errorMessage(error), loading: false })
      },
    )
    return () => controller.abort()
  }, [load, version])

  return { ...state, reload: () => setVersion((value) => value + 1) }
}

export function useDebounced(value: string, milliseconds = 300) {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), milliseconds)
    return () => clearTimeout(timer)
  }, [value, milliseconds])
  return settled
}
