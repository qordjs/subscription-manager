import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Icon } from '@astryxdesign/core/Icon'
import { Layout, LayoutContent, LayoutFooter, LayoutHeader } from '@astryxdesign/core/Layout'
import { StackItem } from '@astryxdesign/core/Stack'

interface PageLayoutProps {
  title: string
  onBack?: () => void
  /** 헤더 오른쪽에 놓는 버튼 등 */
  headerEnd?: ReactNode
  /** 화면 아래에 고정되는 버튼 */
  footer?: ReactNode
  children: ReactNode
}

export function PageLayout({ title, onBack, headerEnd, footer, children }: PageLayoutProps) {
  return (
    <Layout
      contentWidth={640}
      padding={4}
      header={
        <LayoutHeader>
          <HStack gap={2} vAlign="center" hAlign="between">
            <StackItem size="fill" style={{ minWidth: 0 }}>
              <HStack gap={1.5} vAlign="center">
                {onBack && (
                  <Button label="뒤로" variant="ghost" isIconOnly icon={<Icon icon="chevronLeft" />} onClick={onBack} />
                )}
                <Heading level={3} accessibilityLevel={1} maxLines={1}>
                  {title}
                </Heading>
              </HStack>
            </StackItem>
            {headerEnd && <StackItem>{headerEnd}</StackItem>}
          </HStack>
        </LayoutHeader>
      }
      content={<LayoutContent>{children}</LayoutContent>}
      footer={footer && <LayoutFooter>{footer}</LayoutFooter>}
    />
  )
}
