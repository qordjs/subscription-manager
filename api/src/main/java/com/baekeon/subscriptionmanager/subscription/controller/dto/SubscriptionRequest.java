package com.baekeon.subscriptionmanager.subscription.controller.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.baekeon.subscriptionmanager.category.domain.Category;
import com.baekeon.subscriptionmanager.member.domain.Member;
import com.baekeon.subscriptionmanager.subscription.domain.BillingCycle;
import com.baekeon.subscriptionmanager.subscription.domain.Subscription;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/** 구독 등록·수정 공용 요청. */
public record SubscriptionRequest(
        @NotBlank(message = "이름을 입력해 주세요.")
        @Size(max = 100, message = "이름은 100자 이하여야 합니다.")
        String name,

        @NotNull(message = "금액을 입력해 주세요.")
        @Positive(message = "금액은 0보다 커야 합니다.")
        @Digits(integer = 17, fraction = 2, message = "금액은 정수 17자리, 소수 2자리까지 입력할 수 있습니다.")
        BigDecimal amount,

        @NotNull(message = "결제 주기를 선택해 주세요.")
        BillingCycle billingCycle,

        @NotNull(message = "결제 주기 간격을 입력해 주세요.")
        @Min(value = 1, message = "결제 주기 간격은 1 이상이어야 합니다.")
        @Max(value = 365, message = "결제 주기 간격은 365 이하여야 합니다.")
        Integer cycleInterval,

        @NotNull(message = "첫 결제일을 입력해 주세요.")
        LocalDate startDate,

        /** 미분류면 null. */
        Long categoryId) {

    public Subscription toEntity(Member member, Category category) {
        return Subscription.builder()
                .member(member)
                .category(category)
                .name(name)
                .amount(amount)
                .billingCycle(billingCycle)
                .cycleInterval(cycleInterval)
                .startDate(startDate)
                .build();
    }

}
