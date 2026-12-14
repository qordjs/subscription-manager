import type { ReactNode } from 'react'
import { Heading } from '@astryxdesign/core/Heading'
import { Layout, LayoutContent, LayoutFooter } from '@astryxdesign/core/Layout'
import { VStack } from '@astryxdesign/core/VStack'
import { BrandMark } from './BrandMark'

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
          <VStack gap={6} paddingBlockStart={10}>
            <VStack gap={5}>
              <BrandMark />
              <Heading level={1}>{title}</Heading>
            </VStack>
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
