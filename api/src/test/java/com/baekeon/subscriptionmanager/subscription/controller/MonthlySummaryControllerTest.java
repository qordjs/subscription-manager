package com.baekeon.subscriptionmanager.subscription.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import com.baekeon.subscriptionmanager.global.config.SecurityConfig;
import com.baekeon.subscriptionmanager.subscription.controller.dto.MonthlySummaryResponse.CategoryAmount;
import com.baekeon.subscriptionmanager.subscription.controller.dto.MonthlySummaryResponse.DailyPayment;
import com.baekeon.subscriptionmanager.subscription.controller.dto.MonthlySummaryResponse;
import com.baekeon.subscriptionmanager.subscription.service.MonthlySummaryService;
import com.baekeon.subscriptionmanager.subscription.service.SubscriptionService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

/** /api/subscriptions/{id}와 경로가 겹치지 않는지도 확인하려고 두 컨트롤러를 함께 띄운다. */
@WithMockUser
@Import(SecurityConfig.class)
@WebMvcTest({MonthlySummaryController.class, SubscriptionController.class})
class MonthlySummaryControllerTest {

    @Autowired
    private MockMvcTester mvc;

    @MockitoBean
    private MonthlySummaryService monthlySummaryService;

    @MockitoBean
    private SubscriptionService subscriptionService;

    @Test
    @DisplayName("이번 달 총액과 카테고리별 합계를 응답한다")
    void getMonthlySummary() {
        given(monthlySummaryService.getSummary(any())).willReturn(new MonthlySummaryResponse("2026-12",
                new BigDecimal("112500"), List.of(
                        new CategoryAmount(1L, "업무", new BigDecimal("99000")),
                        new CategoryAmount(null, null, new BigDecimal("13500"))),
                List.of(new DailyPayment(LocalDate.of(2026, 12, 5), new BigDecimal("112500")))));

        assertThat(mvc.get().uri("/api/subscriptions/monthly-summary")).hasStatusOk().bodyJson()
                .isStrictlyEqualTo("""
                        {
                          "month": "2026-12",
                          "totalAmount": 112500,
                          "categories": [
                            {"categoryId": 1, "categoryName": "업무", "amount": 99000},
                            {"categoryId": null, "categoryName": null, "amount": 13500}
                          ],
                          "dailyPayments": [{"date": "2026-12-05", "amount": 112500}]
                        }
                        """);
    }

}
