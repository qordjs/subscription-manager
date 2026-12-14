import { type FormEvent, useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog'
import { HStack } from '@astryxdesign/core/HStack'
import { Layout, LayoutContent, LayoutFooter } from '@astryxdesign/core/Layout'
import { TextInput } from '@astryxdesign/core/TextInput'
import { createCategory } from '../api/categories'
import { ApiError } from '../api/client'
import type { CategoryResponse } from '../types/category'

const FORM_ID = 'category-form'

interface CategoryCreateDialogProps {
  isOpen: boolean
  onClose: () => void
  onCreated: (category: CategoryResponse) => void
}

/**
 * 안에 form이 있으므로 다른 form 바깥에 둔다.
 * 내용을 열 때 새로 만들면 포커스가 입력 칸이 아닌 제목으로 가므로, 계속 두고 닫을 때 비운다.
 */
export function CategoryCreateDialog({ isOpen, onClose, onCreated }: CategoryCreateDialogProps) {
  const [name, setName] = useState('')
  const [errorMessage, setErrorMessage] = useState<string>()
  const [isSaving, setIsSaving] = useState(false)

  function handleClose() {
    if (isSaving) return
    setName('')
    setErrorMessage(undefined)
    onClose()
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (isSaving) return

    setErrorMessage(undefined)
    setIsSaving(true)
    try {
      onCreated(await createCategory({ name }))
      setName('')
    } catch (error) {
      const fieldMessage = error instanceof ApiError ? error.fieldErrors[0]?.message : undefined
      setErrorMessage(fieldMessage ?? (error instanceof Error ? error.message : String(error)))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog isOpen={isOpen} onOpenChange={handleClose} purpose="form">
      <Layout
        header={<DialogHeader title="카테고리 추가" />}
        content={
          <LayoutContent>
            <form id={FORM_ID} onSubmit={handleSubmit} noValidate>
              <TextInput
                label="카테고리 이름"
                value={name}
                onChange={(value) => {
                  setName(value)
                  setErrorMessage(undefined)
                }}
                status={errorMessage ? { type: 'error', message: errorMessage } : undefined}
                placeholder="영상"
                size="lg"
                hasAutoFocus
              />
            </form>
          </LayoutContent>
        }
        footer={
          <LayoutFooter>
            <HStack gap={2} hAlign="end">
              <Button label="닫기" size="lg" onClick={handleClose} />
              <Button label="추가" type="submit" form={FORM_ID} variant="primary" size="lg" isLoading={isSaving} />
            </HStack>
          </LayoutFooter>
        }
      />
    </Dialog>
  )
}
