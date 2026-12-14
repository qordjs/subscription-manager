import type { LoginRequest, SignupRequest } from '../types/auth'
import type { FieldError } from '../types/error'

export interface LoginFormValues {
  email: string
  password: string
}

export type LoginFormErrors = Partial<Record<keyof LoginFormValues, string>>

type LoginValidationResult = { request: LoginRequest } | { errors: LoginFormErrors }

export interface SignupFormValues {
  email: string
  password: string
  passwordConfirm: string
}

export type SignupFormErrors = Partial<Record<keyof SignupFormValues, string>>

type SignupValidationResult = { request: SignupRequest } | { errors: SignupFormErrors }

/** 백엔드 LoginRequest의 Validation과 같은 규칙으로 검사한다. */
export function validateLogin(values: LoginFormValues): LoginValidationResult {
  const errors: LoginFormErrors = {}
  const email = values.email.trim()

  if (email === '') {
    errors.email = '이메일을 입력해 주세요.'
  }
  if (values.password.trim() === '') {
    errors.password = '비밀번호를 입력해 주세요.'
  }

  if (Object.keys(errors).length > 0) {
    return { errors }
  }
  return { request: { email, password: values.password } }
}

/** 백엔드 SignupRequest의 Validation과 비밀번호 확인을 검사한다. */
export function validateSignup(values: SignupFormValues): SignupValidationResult {
  const errors: SignupFormErrors = {}
  const email = values.email.trim()

  if (email === '') {
    errors.email = '이메일을 입력해 주세요.'
  } else if (email.length > 255) {
    errors.email = '이메일은 255자 이하여야 합니다.'
  } else if (!/^[^\s@]+@[^\s@]+$/.test(email)) {
    errors.email = '이메일 형식이 올바르지 않습니다.'
  }

  if (values.password === '') {
    errors.password = '비밀번호를 입력해 주세요.'
  } else if (values.password.length < 8 || values.password.length > 64) {
    errors.password = '비밀번호는 8자 이상 64자 이하여야 합니다.'
  } else if (!/^[!-~]*$/.test(values.password)) {
    errors.password = '비밀번호는 영문, 숫자, 특수문자만 쓸 수 있습니다.'
  }

  if (values.passwordConfirm === '') {
    errors.passwordConfirm = '비밀번호 확인을 입력해 주세요.'
  } else if (values.passwordConfirm !== values.password) {
    errors.passwordConfirm = '비밀번호가 일치하지 않습니다.'
  }

  if (Object.keys(errors).length > 0) {
    return { errors }
  }
  return { request: { email, password: values.password } }
}

/** 서버의 필드 오류 목록을 폼 필드별 오류 객체로 바꾼다. 같은 필드는 첫 오류를 쓴다. */
export function toFieldErrors<K extends string>(fieldErrors: FieldError[]): Partial<Record<K, string>> {
  const errors: Partial<Record<K, string>> = {}
  for (const { field, message } of fieldErrors) {
    const key = field as K
    if (errors[key] === undefined) {
      errors[key] = message
    }
  }
  return errors
}
