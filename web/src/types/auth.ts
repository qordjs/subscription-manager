export interface SignupRequest {
  email: string
  /** 8~64자. 영문, 숫자, 특수문자만 */
  password: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface MemberResponse {
  id: number
  email: string
}
