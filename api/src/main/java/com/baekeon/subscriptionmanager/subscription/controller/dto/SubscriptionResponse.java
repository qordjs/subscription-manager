package com.baekeon.subscriptionmanager.subscription.controller.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.baekeon.subscriptionmanager.category.controller.dto.CategoryResponse;
import com.baekeon.subscriptionmanager.category.domain.Category;
import com.baekeon.subscriptionmanager.subscription.domain.BillingCycle;
import com.baekeon.subscriptionmanager.subscription.domain.Subscription;
import com.baekeon.subscriptionmanager.subscription.domain.SubscriptionStatus;

/** 해지된 구독이면 nextBillingDate가, 미분류면 category가 null이다. */
public record SubscriptionResponse(
        Long id,
        String name,
        BigDecimal amount,
        BillingCycle billingCycle,
        int cycleInterval,
        LocalDate startDate,
        SubscriptionStatus status,
        LocalDate canceledAt,
        LocalDate nextBillingDate,
        CategoryResponse category) {

    public static SubscriptionResponse of(Subscription subscription, LocalDate today) {
        Category category = subscription.getCategory();
        return new SubscriptionResponse(
                subscription.getId(),
                subscription.getName(),
                subscription.getAmount(),
                subscription.getBillingCycle(),
                subscription.getCycleInterval(),
                subscription.getStartDate(),
                subscription.getStatus(),
                subscription.getCanceledAt(),
                subscription.nextBillingDate(today),
                category != null ? CategoryResponse.from(category) : null);
    }

}
