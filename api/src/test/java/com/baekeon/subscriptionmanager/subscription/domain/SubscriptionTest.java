package com.baekeon.subscriptionmanager.subscription.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.baekeon.subscriptionmanager.global.error.BusinessException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

class SubscriptionTest {

    @ParameterizedTest(name = "{0} {1}주기, 시작 {2}, 기준일 {3} -> {4}")
    @DisplayName("기준일 당일을 포함해 다음 결제일을 계산한다")
    @CsvSource({
            // 기준일이 시작일보다 이르면 첫 결제일
            "MONTHLY, 1, 2026-03-10, 2026-01-01, 2026-03-10",
            // 기준일이 결제일이면 당일, 하루 지나면 다음 주기
            "MONTHLY, 1, 2026-01-15, 2026-01-15, 2026-01-15",
            "MONTHLY, 1, 2026-01-15, 2026-03-15, 2026-03-15",
            "MONTHLY, 1, 2026-01-15, 2026-03-16, 2026-04-15",
            // 주기별, cycleInterval 2 이상
            "DAILY,   1, 2026-01-01, 2026-01-05, 2026-01-05",
            "DAILY,  10, 2026-01-01, 2026-01-12, 2026-01-21",
            "WEEKLY,  1, 2026-01-01, 2026-01-02, 2026-01-08",
            "WEEKLY,  2, 2026-01-01, 2026-01-02, 2026-01-15",
            "MONTHLY, 3, 2026-01-15, 2026-01-16, 2026-04-15",
            "YEARLY,  1, 2026-05-20, 2026-05-21, 2027-05-20",
            "YEARLY,  2, 2026-05-20, 2026-05-21, 2028-05-20",
            // 월말 시작: 없는 날짜는 말일, 이후에는 원래 날짜로 돌아온다
            "MONTHLY, 1, 2026-01-31, 2026-02-01, 2026-02-28",
            "MONTHLY, 1, 2026-01-31, 2026-02-28, 2026-02-28",
            "MONTHLY, 1, 2026-01-31, 2026-03-01, 2026-03-31",
            "MONTHLY, 1, 2026-01-31, 2026-04-30, 2026-04-30",
            "MONTHLY, 1, 2028-01-31, 2028-02-01, 2028-02-29",
            // 윤년 2/29 시작 연간 구독
            "YEARLY,  1, 2024-02-29, 2025-01-01, 2025-02-28",
            "YEARLY,  1, 2024-02-29, 2025-02-28, 2025-02-28",
            "YEARLY,  1, 2024-02-29, 2027-03-01, 2028-02-29"
    })
    void nextBillingDate(BillingCycle cycle, int interval, LocalDate startDate, LocalDate baseDate,
            LocalDate expected) {
        assertThat(subscription(cycle, interval, startDate).nextBillingDate(baseDate)).isEqualTo(expected);
    }

    @Test
    @DisplayName("주간 구독은 달에 따라 4~5회 결제된다")
    void weeklyBillingDates() {
        Subscription subscription = subscription(BillingCycle.WEEKLY, 1, LocalDate.of(2026, 1, 1));

        assertThat(subscription.billingDatesBetween(LocalDate.of(2026, 1, 1), LocalDate.of(2026, 1, 31)))
                .containsExactly(
                        LocalDate.of(2026, 1, 1),
                        LocalDate.of(2026, 1, 8),
                        LocalDate.of(2026, 1, 15),
                        LocalDate.of(2026, 1, 22),
                        LocalDate.of(2026, 1, 29));
        assertThat(subscription.billingDatesBetween(LocalDate.of(2026, 2, 1), LocalDate.of(2026, 2, 28)))
                .hasSize(4);
    }

    @Test
    @DisplayName("연간 구독은 결제 월에만 결제일이 있다")
    void yearlyBillingDates() {
        Subscription subscription = subscription(BillingCycle.YEARLY, 1, LocalDate.of(2025, 5, 20));

        assertThat(subscription.billingDatesBetween(LocalDate.of(2026, 5, 1), LocalDate.of(2026, 5, 31)))
                .containsExactly(LocalDate.of(2026, 5, 20));
        assertThat(subscription.billingDatesBetween(LocalDate.of(2026, 6, 1), LocalDate.of(2026, 6, 30)))
                .isEmpty();
    }

    @Test
    @DisplayName("기간의 시작일과 종료일에 있는 결제일을 모두 포함한다")
    void billingDatesIncludeBothEnds() {
        Subscription subscription = subscription(BillingCycle.MONTHLY, 1, LocalDate.of(2026, 1, 31));

        assertThat(subscription.billingDatesBetween(LocalDate.of(2026, 1, 31), LocalDate.of(2026, 3, 31)))
                .containsExactly(
                        LocalDate.of(2026, 1, 31),
                        LocalDate.of(2026, 2, 28),
                        LocalDate.of(2026, 3, 31));
    }

    @Test
    @DisplayName("구독 시작 전 기간에는 결제일이 없다")
    void noBillingDatesBeforeStart() {
        Subscription subscription = subscription(BillingCycle.DAILY, 1, LocalDate.of(2026, 3, 1));

        assertThat(subscription.billingDatesBetween(LocalDate.of(2026, 2, 1), LocalDate.of(2026, 2, 28)))
                .isEmpty();
    }

    @ParameterizedTest
    @DisplayName("결제 주기 간격이 1보다 작으면 생성할 수 없다")
    @ValueSource(ints = {0, -1})
    void invalidCycleInterval(int interval) {
        assertThatThrownBy(() -> subscription(BillingCycle.MONTHLY, interval, LocalDate.of(2026, 1, 1)))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    @DisplayName("해지하면 상태와 해지일이 기록되고 다음 결제일이 없다")
    void cancel() {
        Subscription subscription = subscription(BillingCycle.MONTHLY, 1, LocalDate.of(2026, 1, 15));

        subscription.cancel(LocalDate.of(2026, 3, 10));

        assertThat(subscription.getStatus()).isEqualTo(SubscriptionStatus.CANCELED);
        assertThat(subscription.getCanceledAt()).isEqualTo(LocalDate.of(2026, 3, 10));
        assertThat(subscription.nextBillingDate(LocalDate.of(2026, 3, 10))).isNull();
    }

    @Test
    @DisplayName("해지일 전의 결제일만 포함하고 해지일 당일은 제외한다")
    void billingDatesAfterCancel() {
        Subscription subscription = subscription(BillingCycle.WEEKLY, 1, LocalDate.of(2026, 1, 1));

        subscription.cancel(LocalDate.of(2026, 1, 15));

        assertThat(subscription.billingDatesBetween(LocalDate.of(2026, 1, 1), LocalDate.of(2026, 1, 31)))
                .containsExactly(LocalDate.of(2026, 1, 1), LocalDate.of(2026, 1, 8));
        assertThat(subscription.billingDatesBetween(LocalDate.of(2026, 2, 1), LocalDate.of(2026, 2, 28)))
                .isEmpty();
    }

    @Test
    @DisplayName("이미 해지한 구독은 수정하거나 다시 해지할 수 없다")
    void canceledSubscriptionIsImmutable() {
        Subscription subscription = subscription(BillingCycle.MONTHLY, 1, LocalDate.of(2026, 1, 15));
        subscription.cancel(LocalDate.of(2026, 3, 10));

        assertThatThrownBy(() -> subscription.cancel(LocalDate.of(2026, 3, 11)))
                .isInstanceOf(BusinessException.class);
        assertThatThrownBy(() -> subscription.update(null, "변경", BigDecimal.TEN, BillingCycle.MONTHLY, 1,
                LocalDate.of(2026, 1, 15)))
                .isInstanceOf(BusinessException.class);
        assertThat(subscription.getCanceledAt()).isEqualTo(LocalDate.of(2026, 3, 10));
    }

    @Test
    @DisplayName("기간 안의 결제 금액은 결제 횟수만큼 더하고 결제가 없으면 0이다")
    void billingAmount() {
        Subscription subscription = subscription(BillingCycle.WEEKLY, 1, LocalDate.of(2026, 1, 1));

        assertThat(subscription.billingAmountBetween(LocalDate.of(2026, 1, 1), LocalDate.of(2026, 1, 31)))
                .isEqualByComparingTo("64500");
        assertThat(subscription.billingAmountBetween(LocalDate.of(2025, 12, 1), LocalDate.of(2025, 12, 31)))
                .isEqualByComparingTo("0");
    }

    private Subscription subscription(BillingCycle cycle, int interval, LocalDate startDate) {
        return Subscription.builder()
                .name("테스트 구독")
                .amount(new BigDecimal("12900"))
                .billingCycle(cycle)
                .cycleInterval(interval)
                .startDate(startDate)
                .build();
    }

}
