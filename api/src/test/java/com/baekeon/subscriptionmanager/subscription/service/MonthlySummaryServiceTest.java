package com.baekeon.subscriptionmanager.subscription.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.baekeon.subscriptionmanager.category.domain.Category;
import com.baekeon.subscriptionmanager.global.config.JpaConfig;
import com.baekeon.subscriptionmanager.member.TestLogin;
import com.baekeon.subscriptionmanager.member.domain.Member;
import com.baekeon.subscriptionmanager.member.service.CurrentMemberProvider;
import com.baekeon.subscriptionmanager.subscription.controller.dto.MonthlySummaryResponse;
import com.baekeon.subscriptionmanager.subscription.controller.dto.MonthlySummaryResponse.CategoryAmount;
import com.baekeon.subscriptionmanager.subscription.domain.BillingCycle;
import com.baekeon.subscriptionmanager.subscription.domain.Subscription;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.context.annotation.Import;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import({JpaConfig.class, MonthlySummaryService.class, CurrentMemberProvider.class})
class MonthlySummaryServiceTest {

    /** 2026년 1월은 목요일에 시작해 목요일이 5번 있다. */
    private static final LocalDate TODAY = LocalDate.of(2026, 1, 20);

    @Autowired
    private MonthlySummaryService monthlySummaryService;

    @Autowired
    private TestEntityManager entityManager;

    private Member member;

    @BeforeEach
    void setUp() {
        member = entityManager.persist(Member.builder().email("me@local").password("password").build());
        TestLogin.login(member);
    }

    @AfterEach
    void logout() {
        TestLogin.logout();
    }

    @Test
    @DisplayName("구독이 없으면 총액은 0이고 카테고리는 비어 있다")
    void empty() {
        MonthlySummaryResponse summary = monthlySummaryService.getSummary(TODAY);

        assertThat(summary.month()).isEqualTo("2026-01");
        assertThat(summary.totalAmount()).isEqualByComparingTo("0");
        assertThat(summary.categories()).isEmpty();
        assertThat(summary.dailyPayments()).isEmpty();
    }

    @Test
    @DisplayName("주간 구독은 이번 달 결제 횟수만큼 더한다")
    void weekly() {
        persist(null, "1000", BillingCycle.WEEKLY, LocalDate.of(2026, 1, 1));

        assertThat(total(TODAY)).isEqualByComparingTo("5000");
        assertThat(total(LocalDate.of(2026, 2, 10))).isEqualByComparingTo("4000");
    }

    @Test
    @DisplayName("연간 구독은 결제 월에만 전액을 더한다")
    void yearly() {
        persist(null, "120000", BillingCycle.YEARLY, LocalDate.of(2025, 1, 25));

        assertThat(total(TODAY)).isEqualByComparingTo("120000");
        assertThat(total(LocalDate.of(2026, 2, 10))).isEqualByComparingTo("0");
    }

    @Test
    @DisplayName("이미 지난 결제일과 말일 결제를 포함하고 다음 달부터 시작하는 구독은 제외한다")
    void boundaries() {
        persist(null, "100", BillingCycle.MONTHLY, LocalDate.of(2025, 12, 1));
        persist(null, "20", BillingCycle.MONTHLY, LocalDate.of(2025, 12, 31));
        persist(null, "3", BillingCycle.MONTHLY, LocalDate.of(2026, 2, 1));

        assertThat(total(TODAY)).isEqualByComparingTo("120");
    }

    @Test
    @DisplayName("이번 달에 해지한 구독은 해지일 전의 결제만 더한다")
    void canceledInMonth() {
        persist(null, "1000", BillingCycle.WEEKLY, LocalDate.of(2026, 1, 1)).cancel(LocalDate.of(2026, 1, 15));

        assertThat(total(TODAY)).isEqualByComparingTo("2000");
        assertThat(total(LocalDate.of(2026, 2, 10))).isEqualByComparingTo("0");
    }

    @Test
    @DisplayName("카테고리별 합계는 금액이 큰 순이고 미분류를 포함하며 결제가 없는 카테고리는 빠진다")
    void byCategory() {
        Category video = category(member, "영상");
        Category work = category(member, "업무");
        Category yearly = category(member, "연간");
        persist(video, "13500", BillingCycle.MONTHLY, LocalDate.of(2025, 1, 5));
        persist(video, "14900.50", BillingCycle.MONTHLY, LocalDate.of(2025, 1, 25));
        persist(work, "99000", BillingCycle.MONTHLY, LocalDate.of(2025, 1, 10));
        persist(null, "1000", BillingCycle.MONTHLY, LocalDate.of(2025, 1, 10));
        persist(null, "500", BillingCycle.MONTHLY, LocalDate.of(2025, 1, 10));
        persist(yearly, "50000", BillingCycle.YEARLY, LocalDate.of(2025, 6, 1));

        MonthlySummaryResponse summary = monthlySummaryService.getSummary(TODAY);

        assertThat(summary.categories())
                .extracting(CategoryAmount::categoryId, CategoryAmount::categoryName,
                        category -> category.amount().stripTrailingZeros().toPlainString())
                .containsExactly(
                        tuple(work.getId(), "업무", "99000"),
                        tuple(video.getId(), "영상", "28400.5"),
                        tuple(null, null, "1500"));
        assertThat(summary.totalAmount()).isEqualByComparingTo("128900.50");
    }

    @Test
    @DisplayName("날짜별 결제는 날짜순이고 같은 날 결제를 합치며 총액과 같다")
    void dailyPayments() {
        persist(null, "1000", BillingCycle.WEEKLY, LocalDate.of(2026, 1, 8));
        persist(null, "13500", BillingCycle.MONTHLY, LocalDate.of(2025, 12, 15));
        persist(null, "500", BillingCycle.MONTHLY, LocalDate.of(2025, 12, 3));

        MonthlySummaryResponse summary = monthlySummaryService.getSummary(TODAY);

        assertThat(summary.dailyPayments())
                .extracting(payment -> payment.date().getDayOfMonth(), payment -> payment.amount().intValueExact())
                .containsExactly(tuple(3, 500), tuple(8, 1000), tuple(15, 14500), tuple(22, 1000), tuple(29, 1000));
        assertThat(summary.totalAmount()).isEqualByComparingTo("18000");
    }

    @Test
    @DisplayName("다른 회원의 구독은 더하지 않는다")
    void otherMember() {
        Member other = entityManager.persist(Member.builder().email("other@local").password("password").build());
        entityManager.persist(subscription(other, null, "9999", BillingCycle.MONTHLY, LocalDate.of(2026, 1, 1)));

        assertThat(total(TODAY)).isEqualByComparingTo("0");
    }

    private BigDecimal total(LocalDate today) {
        return monthlySummaryService.getSummary(today).totalAmount();
    }

    private Category category(Member owner, String name) {
        return entityManager.persist(Category.builder().member(owner).name(name).build());
    }

    private Subscription persist(Category category, String amount, BillingCycle cycle, LocalDate startDate) {
        return entityManager.persist(subscription(member, category, amount, cycle, startDate));
    }

    private Subscription subscription(Member owner, Category category, String amount, BillingCycle cycle,
            LocalDate startDate) {
        return Subscription.builder()
                .member(owner)
                .category(category)
                .name("구독")
                .amount(new BigDecimal(amount))
                .billingCycle(cycle)
                .cycleInterval(1)
                .startDate(startDate)
                .build();
    }

}
