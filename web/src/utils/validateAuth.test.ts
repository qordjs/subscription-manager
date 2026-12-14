import { expect, test } from 'vitest'
import {
  type LoginFormValues,
  type SignupFormValues,
  toFieldErrors,
  validateLogin,
  validateSignup,
} from './validateAuth'

const VALID_LOGIN: LoginFormValues = {
  email: 'me@example.com',
  password: 'Password1!',
}

const VALID_SIGNUP: SignupFormValues = {
  email: 'me@example.com',
  password: 'Password1!',
  passwordConfirm: 'Password1!',
}

test('올바른 로그인 입력은 이메일 앞뒤 공백만 정리해 요청으로 바꾼다', () => {
  expect(validateLogin({ email: ' me@example.com ', password: 'Password1!' })).toEqual({
    request: { email: 'me@example.com', password: 'Password1!' },
  })
})

test.each<[keyof LoginFormValues, string]>([
  ['email', ''],
  ['email', '   '],
  ['password', ''],
  ['password', '   '],
])('로그인에서 %s 값이 "%s"이면 그 항목만 오류다', (field, value) => {
  expect(validateLogin({ ...VALID_LOGIN, [field]: value })).toEqual({
    errors: { [field]: expect.any(String) },
  })
})

test('올바른 회원가입 입력은 API 요청으로 바꾼다', () => {
  expect(validateSignup({ ...VALID_SIGNUP, email: ' me@example.com ' })).toEqual({
    request: { email: 'me@example.com', password: 'Password1!' },
  })
})

test.each<[keyof SignupFormValues, string]>([
  ['email', ''],
  ['email', '   '],
  ['email', 'not-an-email'],
  ['email', 'a b@example.com'],
  ['email', `${'a'.repeat(245)}@example.com`],
  ['password', ''],
  ['password', '1234567'],
  ['password', 'a'.repeat(65)],
  ['password', 'pass word1!'],
  ['password', '비밀번호1234!'],
  ['passwordConfirm', ''],
  ['passwordConfirm', 'Different1!'],
])('회원가입에서 %s 값이 "%s"이면 오류다', (field, value) => {
  const result = validateSignup({ ...VALID_SIGNUP, [field]: value })

  expect(result).toHaveProperty('errors')
  expect('errors' in result ? result.errors[field] : undefined).toEqual(expect.any(String))
})

test('회원가입 비밀번호 경계값(8자, 64자, 특수문자 포함)은 통과한다', () => {
  const minPassword = 'a1!@#$%^'
  const maxPassword = 'a'.repeat(64)

  expect(validateSignup({ ...VALID_SIGNUP, password: minPassword, passwordConfirm: minPassword })).toHaveProperty(
    'request',
  )
  expect(validateSignup({ ...VALID_SIGNUP, password: maxPassword, passwordConfirm: maxPassword })).toHaveProperty(
    'request',
  )
})

test('회원가입 비밀번호 확인이 다르면 passwordConfirm 오류만 반환한다', () => {
  expect(validateSignup({ ...VALID_SIGNUP, passwordConfirm: 'OtherPass1!' })).toEqual({
    errors: { passwordConfirm: '비밀번호가 일치하지 않습니다.' },
  })
})

test('toFieldErrors는 필드별 첫 번째 오류 메시지를 담는다', () => {
  expect(
    toFieldErrors<'email' | 'password'>([
      { field: 'password', message: '첫 번째 오류' },
      { field: 'password', message: '두 번째 오류' },
      { field: 'email', message: '이메일 오류' },
    ]),
  ).toEqual({
    password: '첫 번째 오류',
    email: '이메일 오류',
  })
})
