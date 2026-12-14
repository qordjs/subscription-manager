import { type FormEvent, useState } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { FormLayout } from '@astryxdesign/core/FormLayout'
import { Link } from '@astryxdesign/core/Link'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { signup } from '../api/auth'
import { ApiError } from '../api/client'
import { AuthLayout } from '../components/AuthLayout'
import { ReplaceRouterLink } from '../components/RouterLink'
import type { MemberResponse } from '../types/auth'
import {
  type SignupFormErrors,
  type SignupFormValues,
  toFieldErrors,
  validateSignup,
} from '../utils/validateAuth'

const FORM_ID = 'signup-form'

interface SignupPageProps {
  onAuthenticated: (member: MemberResponse) => void
}

export function SignupPage({ onAuthenticated }: SignupPageProps) {
  const [values, setValues] = useState<SignupFormValues>({ email: '', password: '', passwordConfirm: '' })
  const [errors, setErrors] = useState<SignupFormErrors>({})
  const [formError, setFormError] = useState<string>()
  const [isSubmitting, setIsSubmitting] = useState(false)

  function change<K extends keyof SignupFormValues>(field: K, value: SignupFormValues[K]) {
    setValues((previous) => ({ ...previous, [field]: value }))
    setErrors((previous) => ({
      ...previous,
      [field]: undefined,
      ...(field === 'password' ? { passwordConfirm: undefined } : undefined),
    }))
    setFormError(undefined)
  }

  function status(field: keyof SignupFormValues) {
    const message = errors[field]
    return message ? { type: 'error' as const, message } : undefined
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (isSubmitting) return

    setFormError(undefined)
    const result = validateSignup(values)
    if ('errors' in result) {
      setErrors(result.errors)
      return
    }

    setErrors({})
    setIsSubmitting(true)
    try {
      onAuthenticated(await signup(result.request))
    } catch (error) {
      if (error instanceof ApiError && error.fieldErrors.length > 0) {
        setErrors(toFieldErrors<keyof SignupFormValues>(error.fieldErrors))
      } else if (error instanceof ApiError && error.code === 'EMAIL_DUPLICATED') {
        setErrors({ email: error.message })
      } else {
        setFormError(error instanceof Error ? error.message : String(error))
      }
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="회원가입"
      footer={
        <>
          <Button
            label="회원가입"
            type="submit"
            form={FORM_ID}
            variant="primary"
            size="lg"
            width="100%"
            isLoading={isSubmitting}
          />
          <Text type="supporting" color="secondary">
            이미 계정이 있나요?{' '}
            <Link href="/login" as={ReplaceRouterLink} type="inherit">
              로그인
            </Link>
          </Text>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} noValidate>
        <FormLayout defaultOptionality="required">
          {formError && <Banner status="error" title="가입하지 못했습니다" description={formError} role="alert" />}
          <TextInput
            label="이메일"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={(value) => change('email', value)}
            status={status('email')}
            placeholder="me@example.com"
            size="lg"
            isRequired
          />
          <TextInput
            label="비밀번호"
            description="8~64자, 영문·숫자·특수문자만 사용할 수 있습니다."
            type="password"
            autoComplete="new-password"
            value={values.password}
            onChange={(value) => change('password', value)}
            status={status('password')}
            size="lg"
            isRequired
          />
          <TextInput
            label="비밀번호 확인"
            type="password"
            autoComplete="new-password"
            value={values.passwordConfirm}
            onChange={(value) => change('passwordConfirm', value)}
            status={status('passwordConfirm')}
            size="lg"
            isRequired
          />
        </FormLayout>
      </form>
    </AuthLayout>
  )
}
