import { useCallback, useEffect, useState } from 'react'

interface FetchState<T> {
  data?: T
  error?: Error
}

/** 화면에 들어올 때 데이터를 불러온다. load는 렌더마다 바뀌지 않는 함수여야 한다. */
export function useFetch<T>(load: () => Promise<T>) {
  const [state, setState] = useState<FetchState<T>>({})
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let ignored = false // 화면을 떠났거나 다시 요청했으면 늦게 온 응답을 버린다
    load().then(
      (data) => {
        if (!ignored) setState({ data })
      },
      (error: Error) => {
        if (!ignored) setState({ error })
      },
    )
    return () => {
      ignored = true
    }
  }, [load, attempt])

  const reload = useCallback(() => {
    setState({})
    setAttempt((count) => count + 1)
  }, [])

  const setData = useCallback((data: T) => setState({ data }), [])

  return { ...state, reload, setData }
}
