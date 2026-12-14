package com.baekeon.subscriptionmanager.subscription.domain;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import com.baekeon.subscriptionmanager.category.domain.Category;
import com.baekeon.subscriptionmanager.global.domain.BaseTimeEntity;
import com.baekeon.subscriptionmanager.global.error.BusinessException;
import com.baekeon.subscriptionmanager.global.error.ErrorCode;
import com.baekeon.subscriptionmanager.member.domain.Member;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Subscription extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "member_id", nullable = false)
    private Member member;

    /** 미분류면 null. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id")
    private Category category;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private BillingCycle billingCycle;

    @Column(nullable = false)
    private int cycleInterval;

    /** 첫 결제일. */
    @Column(nullable = false)
    private LocalDate startDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private SubscriptionStatus status;

    private LocalDate canceledAt;

    @Builder
    private Subscription(Member member, Category category, String name, BigDecimal amount, BillingCycle billingCycle,
            int cycleInterval, LocalDate startDate) {
        this.member = member;
        assign(category, name, amount, billingCycle, cycleInterval, startDate);
        this.status = SubscriptionStatus.ACTIVE;
    }

    public void update(Category category, String name, BigDecimal amount, BillingCycle billingCycle, int cycleInterval,
            LocalDate startDate) {
        validateNotCanceled();
        assign(category, name, amount, billingCycle, cycleInterval, startDate);
    }

    public void cancel(LocalDate canceledAt) {
        validateNotCanceled();
        this.status = SubscriptionStatus.CANCELED;
        this.canceledAt = canceledAt;
    }

    /** 기준일 당일을 포함해 가장 가까운 결제일. 해지된 구독이면 null. */
    public LocalDate nextBillingDate(LocalDate baseDate) {
        if (status == SubscriptionStatus.CANCELED) {
            return null;
        }
        return billingDateAt(firstSequenceFrom(baseDate));
    }

    /** from~to(양 끝 포함) 안의 결제일 목록. 해지일 당일과 그 이후는 제외한다. */
    public List<LocalDate> billingDatesBetween(LocalDate from, LocalDate to) {
        LocalDate end = canceledAt != null && !canceledAt.isAfter(to) ? canceledAt.minusDays(1) : to;
        List<LocalDate> dates = new ArrayList<>();
        long sequence = firstSequenceFrom(from);
        for (LocalDate date = billingDateAt(sequence); !date.isAfter(end); date = billingDateAt(++sequence)) {
            dates.add(date);
        }
        return dates;
    }

    /** from~to(양 끝 포함) 안에 결제되는 금액의 합. */
    public BigDecimal billingAmountBetween(LocalDate from, LocalDate to) {
        return amount.multiply(BigDecimal.valueOf(billingDatesBetween(from, to).size()));
    }

    private void validateNotCanceled() {
        if (status == SubscriptionStatus.CANCELED) {
            throw new BusinessException(ErrorCode.SUBSCRIPTION_ALREADY_CANCELED);
        }
    }

    private void assign(Category category, String name, BigDecimal amount, BillingCycle billingCycle,
            int cycleInterval, LocalDate startDate) {
        if (cycleInterval < 1) {
            throw new IllegalArgumentException("결제 주기 간격은 1 이상이어야 합니다: " + cycleInterval);
        }
        this.category = category;
        this.name = name;
        this.amount = amount;
        this.billingCycle = billingCycle;
        this.cycleInterval = cycleInterval;
        this.startDate = startDate;
    }

    private long firstSequenceFrom(LocalDate baseDate) {
        if (!baseDate.isAfter(startDate)) {
            return 0;
        }
        long sequence = billingCycle.countBetween(startDate, baseDate) / cycleInterval;
        while (billingDateAt(sequence).isBefore(baseDate)) {
            sequence++;
        }
        return sequence;
    }

    /** 직전 결제일이 아니라 시작일에서 계산해야 1/31 -> 2/28 -> 3/31처럼 원래 날짜로 돌아온다. */
    private LocalDate billingDateAt(long sequence) {
        return billingCycle.plus(startDate, sequence * cycleInterval);
    }

}
