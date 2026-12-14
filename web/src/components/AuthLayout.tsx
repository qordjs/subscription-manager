import type { ReactNode } from 'react'
import { Heading } from '@astryxdesign/core/Heading'
import { Layout, LayoutContent, LayoutFooter } from '@astryxdesign/core/Layout'
import { VStack } from '@astryxdesign/core/VStack'

interface AuthLayoutProps {
  title: ReactNode
  footer: ReactNode
  children: ReactNode
}

export function AuthLayout({ title, footer, children }: AuthLayoutProps) {
  return (
    <Layout
      contentWidth={640}
      padding={4}
      content={
        <LayoutContent>
          <VStack gap={6} paddingBlockStart={8}>
            <Heading level={1}>{title}</Heading>
            {children}
          </VStack>
        </LayoutContent>
      }
      footer={
        <LayoutFooter>
          <VStack gap={3} hAlign="center">
            {footer}
          </VStack>
        </LayoutFooter>
      }
    />
  )
}
