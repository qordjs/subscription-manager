/** 이번 달에 결제일이 돌아오는 금액의 합 */
export interface MonthlySummaryResponse {
  /** yyyy-MM */
  month: string
  totalAmount: number
  /** 금액이 큰 순. 이번 달 결제가 없는 카테고리는 빠진다 */
  categories: CategoryAmount[]
  /** 날짜순. 결제가 없는 날은 빠진다 */
  dailyPayments: DailyPayment[]
}

/** 미분류면 categoryId와 categoryName이 null */
export interface CategoryAmount {
  categoryId: number | null
  categoryName: string | null
  amount: number
}

/** 하루에 결제되는 금액의 합 */
export interface DailyPayment {
  /** yyyy-MM-dd */
  date: string
  amount: number
}
