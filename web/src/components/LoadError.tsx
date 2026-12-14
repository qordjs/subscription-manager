import { Button } from '@astryxdesign/core/Button'
import { EmptyState } from '@astryxdesign/core/EmptyState'

interface LoadErrorProps {
  error: Error
  onRetry: () => void
}

export function LoadError({ error, onRetry }: LoadErrorProps) {
  return (
    <EmptyState
      headingLevel={2}
      title="불러오지 못했습니다"
      description={error.message}
      actions={<Button label="다시 시도" onClick={onRetry} />}
    />
  )
}
