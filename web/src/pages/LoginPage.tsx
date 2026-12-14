import { type FormEvent, useState } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { FormLayout } from '@astryxdesign/core/FormLayout'
import { Link } from '@astryxdesign/core/Link'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { login } from '../api/auth'
import { ApiError } from '../api/client'
import { AuthLayout } from '../components/AuthLayout'
import { ReplaceRouterLink } from '../components/RouterLink'
import type { MemberResponse } from '../types/auth'
import {
  type LoginFormErrors,
  type LoginFormValues,
  toFieldErrors,
  validateLogin,
} from '../utils/validateAuth'

const FORM_ID = 'login-form'

interface LoginPageProps {
  onAuthenticated: (member: MemberResponse) => void
}

export function LoginPage({ onAuthenticated }: LoginPageProps) {
  const [values, setValues] = useState<LoginFormValues>({ email: '', password: '' })
  const [errors, setErrors] = useState<LoginFormErrors>({})
  const [loginError, setLoginError] = useState<string>()
  const [formError, setFormError] = useState<string>()
  const [isSubmitting, setIsSubmitting] = useState(false)

  function change<K extends keyof LoginFormValues>(field: K, value: LoginFormValues[K]) {
    setValues((previous) => ({ ...previous, [field]: value }))
    setErrors((previous) => ({ ...previous, [field]: undefined }))
    setLoginError(undefined)
    setFormError(undefined)
  }

  function status(field: keyof LoginFormValues) {
    const message = field === 'password' ? (errors.password ?? loginError) : errors[field]
    return message ? { type: 'error' as const, message } : undefined
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (isSubmitting) return

    setLoginError(undefined)
    setFormError(undefined)
    const result = validateLogin(values)
    if ('errors' in result) {
      setErrors(result.errors)
      return
    }

    setErrors({})
    setIsSubmitting(true)
    try {
      onAuthenticated(await login(result.request))
    } catch (error) {
      if (error instanceof ApiError && error.fieldErrors.length > 0) {
        setErrors(toFieldErrors<keyof LoginFormValues>(error.fieldErrors))
      } else if (error instanceof ApiError && error.code === 'LOGIN_FAILED') {
        setLoginError(error.message)
      } else {
        setFormError(error instanceof Error ? error.message : String(error))
      }
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title={
        <>
          이번 달 나갈 돈,
          <br />
          미리 확인하세요
        </>
      }
      footer={
        <>
          <Button
            label="로그인"
            type="submit"
            form={FORM_ID}
            variant="primary"
            size="lg"
            width="100%"
            isLoading={isSubmitting}
          />
          <Text type="supporting" color="secondary">
            처음이신가요?{' '}
            <Link href="/signup" as={ReplaceRouterLink} type="inherit">
              회원가입
            </Link>
          </Text>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} noValidate>
        <FormLayout defaultOptionality="required">
          {formError && <Banner status="error" title="로그인하지 못했습니다" description={formError} role="alert" />}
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
            type="password"
            autoComplete="current-password"
            value={values.password}
            onChange={(value) => change('password', value)}
            status={status('password')}
            size="lg"
            isRequired
          />
        </FormLayout>
      </form>
    </AuthLayout>
  )
}
