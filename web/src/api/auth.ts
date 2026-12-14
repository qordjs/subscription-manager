import type { LoginRequest, MemberResponse, SignupRequest } from '../types/auth'
import { request } from './client'

const BASE_PATH = '/api/auth'

/** 로그인하지 않았으면 code가 UNAUTHENTICATED인 ApiError를 던진다. */
export function getMe() {
  return request<MemberResponse>(`${BASE_PATH}/me`)
}

/** 가입하면 바로 로그인된다. */
export function signup(body: SignupRequest) {
  return request<MemberResponse>(`${BASE_PATH}/signup`, { method: 'POST', body })
}

export function login(body: LoginRequest) {
  return request<MemberResponse>(`${BASE_PATH}/login`, { method: 'POST', body })
}

export function logout() {
  return request<void>(`${BASE_PATH}/logout`, { method: 'POST' })
}
