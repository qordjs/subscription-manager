import { useLocation, useNavigate } from 'react-router'

const REPLACED = 'replacedFirstEntry'

/** 이전 화면으로 돌아간다. 주소로 바로 들어와 이전 화면이 없으면 fallback으로 보낸다. */
export function useGoBack(fallback: string) {
  const navigate = useNavigate()
  const { key, state } = useLocation()
  // 첫 화면의 key는 'default'다. 첫 화면을 fallback으로 바꿔치기한 경우도 이전 화면이 없다.
  const isFirstEntry = key === 'default' || state === REPLACED

  return () => {
    if (isFirstEntry) {
      navigate(fallback, { replace: true, state: REPLACED })
    } else {
      navigate(-1)
    }
  }
}
