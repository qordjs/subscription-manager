package com.baekeon.subscriptionmanager.subscription.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

import com.baekeon.subscriptionmanager.category.domain.Category;
import com.baekeon.subscriptionmanager.member.service.CurrentMemberProvider;
import com.baekeon.subscriptionmanager.subscription.controller.dto.MonthlySummaryResponse;
import com.baekeon.subscriptionmanager.subscription.controller.dto.MonthlySummaryResponse.CategoryAmount;
import com.baekeon.subscriptionmanager.subscription.controller.dto.MonthlySummaryResponse.DailyPayment;
import com.baekeon.subscriptionmanager.subscription.domain.Subscription;
import com.baekeon.subscriptionmanager.subscription.repository.SubscriptionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MonthlySummaryService {

    private static final Comparator<CategoryAmount> LARGEST_FIRST = Comparator.comparing(CategoryAmount::amount)
            .reversed()
            .thenComparing(CategoryAmount::categoryName, Comparator.nullsLast(Comparator.<String>naturalOrder()));

    private final SubscriptionRepository subscriptionRepository;
    private final CurrentMemberProvider currentMemberProvider;

    /** today가 속한 달(1일~말일)에 결제되는 금액의 합. 이미 지난 결제일도 포함한다. */
    public MonthlySummaryResponse getSummary(LocalDate today) {
        YearMonth month = YearMonth.from(today);

        // 미분류는 key가 null이다
        Map<Long, CategoryAmount> amounts = new HashMap<>();
        Map<LocalDate, BigDecimal> dailyAmounts = new TreeMap<>();
        for (Subscription subscription : subscriptionRepository
                .findAllByMemberId(currentMemberProvider.get().getId())) {
            BigDecimal amount = subscription.billingAmountBetween(month.atDay(1), month.atEndOfMonth());
            if (amount.signum() > 0) {
                CategoryAmount added = toCategoryAmount(subscription.getCategory(), amount);
                amounts.merge(added.categoryId(), added, MonthlySummaryService::add);
            }
            for (LocalDate date : subscription.billingDatesBetween(month.atDay(1), month.atEndOfMonth())) {
                dailyAmounts.merge(date, subscription.getAmount(), BigDecimal::add);
            }
        }

        List<CategoryAmount> categories = amounts.values().stream().sorted(LARGEST_FIRST).toList();
        BigDecimal total = categories.stream().map(CategoryAmount::amount).reduce(BigDecimal.ZERO, BigDecimal::add);
        List<DailyPayment> dailyPayments = dailyAmounts.entrySet().stream()
                .map(entry -> new DailyPayment(entry.getKey(), entry.getValue()))
                .toList();
        return new MonthlySummaryResponse(month.toString(), total, categories, dailyPayments);
    }

    private static CategoryAmount toCategoryAmount(Category category, BigDecimal amount) {
        return category != null
                ? new CategoryAmount(category.getId(), category.getName(), amount)
                : new CategoryAmount(null, null, amount);
    }

    private static CategoryAmount add(CategoryAmount a, CategoryAmount b) {
        return new CategoryAmount(a.categoryId(), a.categoryName(), a.amount().add(b.amount()));
    }

}
