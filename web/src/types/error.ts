export interface FieldError {
  field: string
  message: string
}

/** 백엔드 공통 에러 응답 (ProblemDetail + code + errors) */
export interface ErrorResponse {
  title: string
  status: number
  detail: string
  instance: string
  code: string
  /** Validation 실패일 때만 있다 */
  errors?: FieldError[]
}
