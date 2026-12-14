package com.baekeon.subscriptionmanager.subscription.domain;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

import lombok.RequiredArgsConstructor;

@RequiredArgsConstructor
public enum BillingCycle {
    DAILY(ChronoUnit.DAYS),
    WEEKLY(ChronoUnit.WEEKS),
    MONTHLY(ChronoUnit.MONTHS),
    YEARLY(ChronoUnit.YEARS);

    private final ChronoUnit unit;

    /** 더한 달에 같은 날짜가 없으면 그 달의 말일이 된다. */
    LocalDate plus(LocalDate date, long amount) {
        return date.plus(amount, unit);
    }

    /** 두 날짜 사이에 완전히 지난 주기 수. */
    long countBetween(LocalDate from, LocalDate to) {
        return unit.between(from, to);
    }

}
