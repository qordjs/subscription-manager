package com.baekeon.subscriptionmanager.subscription.controller.dto;

import java.math.BigDecimal;
import java.util.List;

/** month는 yyyy-MM. categories는 금액이 큰 순이고 결제가 없는 카테고리는 빠진다. */
public record MonthlySummaryResponse(String month, BigDecimal totalAmount, List<CategoryAmount> categories) {

    /** 미분류면 categoryId와 categoryName이 null이다. */
    public record CategoryAmount(Long categoryId, String categoryName, BigDecimal amount) {
    }

}
