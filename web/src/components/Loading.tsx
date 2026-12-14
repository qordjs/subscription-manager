import { Center } from '@astryxdesign/core/Center'
import { Spinner } from '@astryxdesign/core/Spinner'

export function Loading() {
  return (
    <Center>
      <Spinner size="lg" aria-label="불러오는 중" />
    </Center>
  )
}
