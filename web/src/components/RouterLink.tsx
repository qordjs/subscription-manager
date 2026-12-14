import type { ComponentProps } from 'react'
import { Link } from 'react-router'

/** Astryx의 href 링크가 페이지를 새로 불러오지 않고 React Router로 이동하게 한다. */
export function RouterLink({ href = '', ...props }: ComponentProps<'a'>) {
  return <Link {...props} to={href} />
}
