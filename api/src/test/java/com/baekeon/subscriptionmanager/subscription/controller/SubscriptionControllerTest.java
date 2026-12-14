package com.baekeon.subscriptionmanager.subscription.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import com.baekeon.subscriptionmanager.category.controller.dto.CategoryResponse;
import com.baekeon.subscriptionmanager.global.config.SecurityConfig;
import com.baekeon.subscriptionmanager.global.error.BusinessException;
import com.baekeon.subscriptionmanager.global.error.ErrorCode;
import com.baekeon.subscriptionmanager.subscription.controller.dto.SubscriptionRequest;
import com.baekeon.subscriptionmanager.subscription.controller.dto.SubscriptionResponse;
import com.baekeon.subscriptionmanager.subscription.domain.BillingCycle;
import com.baekeon.subscriptionmanager.subscription.domain.SubscriptionStatus;
import com.baekeon.subscriptionmanager.subscription.service.SubscriptionService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@WithMockUser
@Import(SecurityConfig.class)
@WebMvcTest(SubscriptionController.class)
class SubscriptionControllerTest {

    private static final String VALID_BODY = body("\"넷플릭스\"", "13500", "\"MONTHLY\"", "1", "\"2026-01-31\"");

    private static final SubscriptionRequest REQUEST = new SubscriptionRequest("넷플릭스", new BigDecimal("13500"),
            BillingCycle.MONTHLY, 1, LocalDate.of(2026, 1, 31), null);

    private static final SubscriptionResponse RESPONSE = new SubscriptionResponse(1L, "넷플릭스",
            new BigDecimal("13500"), BillingCycle.MONTHLY, 1, LocalDate.of(2026, 1, 31), SubscriptionStatus.ACTIVE,
            null, LocalDate.of(2026, 2, 28), new CategoryResponse(7L, "영상"));

    @Autowired
    private MockMvcTester mvc;

    @MockitoBean
    private SubscriptionService subscriptionService;

    @Test
    @DisplayName("구독을 등록하면 201과 등록된 구독을 응답한다")
    void create() {
        given(subscriptionService.create(REQUEST)).willReturn(RESPONSE);

        assertThat(post(VALID_BODY)).hasStatus(HttpStatus.CREATED).bodyJson().isStrictlyEqualTo("""
                {
                  "id": 1, "name": "넷플릭스", "amount": 13500, "billingCycle": "MONTHLY", "cycleInterval": 1,
                  "startDate": "2026-01-31", "status": "ACTIVE", "canceledAt": null, "nextBillingDate": "2026-02-28",
                  "category": {"id": 7, "name": "영상"}
                }
                """);
    }

    @Test
    @DisplayName("목록과 상세를 조회한다")
    void find() {
        given(subscriptionService.findAll()).willReturn(List.of(RESPONSE));
        given(subscriptionService.findById(1L)).willReturn(RESPONSE);

        assertThat(mvc.get().uri("/api/subscriptions")).hasStatusOk()
                .bodyJson().extractingPath("$[0].id").isEqualTo(1);
        assertThat(mvc.get().uri("/api/subscriptions/1")).hasStatusOk()
                .bodyJson().extractingPath("$.name").isEqualTo("넷플릭스");
    }

    @Test
    @DisplayName("구독을 수정하고 해지한다")
    void updateAndCancel() {
        given(subscriptionService.update(1L, REQUEST)).willReturn(RESPONSE);
        given(subscriptionService.cancel(1L)).willReturn(RESPONSE);

        assertThat(mvc.put().with(csrf()).uri("/api/subscriptions/1").contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .hasStatusOk().bodyJson().extractingPath("$.id").isEqualTo(1);
        assertThat(mvc.post().with(csrf()).uri("/api/subscriptions/1/cancel"))
                .hasStatusOk().bodyJson().extractingPath("$.id").isEqualTo(1);
    }

    @ParameterizedTest(name = "{0}: {1}, {2}, {3}, {4}, {5}")
    @DisplayName("입력값이 잘못되면 400과 필드별 에러를 응답한다")
    @CsvSource(quoteCharacter = '`', textBlock = """
            name,          " ", 13500, "MONTHLY", 1,    "2026-01-31"
            amount,        "a", 0,     "MONTHLY", 1,    "2026-01-31"
            amount,        "a", 1.234, "MONTHLY", 1,    "2026-01-31"
            amount,        "a", null,  "MONTHLY", 1,    "2026-01-31"
            billingCycle,  "a", 13500, null,      1,    "2026-01-31"
            cycleInterval, "a", 13500, "MONTHLY", 0,    "2026-01-31"
            cycleInterval, "a", 13500, "MONTHLY", 366,  "2026-01-31"
            cycleInterval, "a", 13500, "MONTHLY", null, "2026-01-31"
            startDate,     "a", 13500, "MONTHLY", 1,    null
            """)
    void validationFailure(String field, String name, String amount, String cycle, String interval,
            String startDate) {
        MvcTestResult result = post(body(name, amount, cycle, interval, startDate));

        assertError(result, HttpStatus.BAD_REQUEST, "INVALID_REQUEST");
        assertThat(result).hasContentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON);
        assertThat(result).bodyJson().extractingPath("$.instance").isEqualTo("/api/subscriptions");
        assertThat(result).bodyJson().extractingPath("$.errors.length()").isEqualTo(1);
        assertThat(result).bodyJson().extractingPath("$.errors[0].field").isEqualTo(field);
        assertThat(result).bodyJson().extractingPath("$.errors[0].message").asString().isNotBlank();
        verifyNoInteractions(subscriptionService);
    }

    @Test
    @DisplayName("JSON이나 경로 변수의 형식이 잘못되면 400을 응답한다")
    void malformedRequest() {
        assertError(post("{"), HttpStatus.BAD_REQUEST, "INVALID_REQUEST");
        assertError(post(body("\"a\"", "1", "\"HOURLY\"", "1", "\"2026-01-31\"")), HttpStatus.BAD_REQUEST,
                "INVALID_REQUEST");
        assertError(mvc.get().uri("/api/subscriptions/abc").exchange(), HttpStatus.BAD_REQUEST, "INVALID_REQUEST");
    }

    @Test
    @DisplayName("없는 구독이면 404를 응답한다")
    void notFound() {
        BusinessException notFound = new BusinessException(ErrorCode.SUBSCRIPTION_NOT_FOUND);
        given(subscriptionService.findById(99L)).willThrow(notFound);
        given(subscriptionService.update(eq(99L), any())).willThrow(notFound);
        given(subscriptionService.cancel(99L)).willThrow(notFound);

        assertError(mvc.get().uri("/api/subscriptions/99").exchange(), HttpStatus.NOT_FOUND,
                "SUBSCRIPTION_NOT_FOUND");
        assertError(mvc.put().with(csrf()).uri("/api/subscriptions/99").contentType(MediaType.APPLICATION_JSON)
                .content(VALID_BODY).exchange(), HttpStatus.NOT_FOUND, "SUBSCRIPTION_NOT_FOUND");
        assertError(mvc.post().with(csrf()).uri("/api/subscriptions/99/cancel").exchange(), HttpStatus.NOT_FOUND,
                "SUBSCRIPTION_NOT_FOUND");
    }

    @Test
    @DisplayName("이미 해지한 구독을 다시 해지하면 409를 응답한다")
    void alreadyCanceled() {
        given(subscriptionService.cancel(1L))
                .willThrow(new BusinessException(ErrorCode.SUBSCRIPTION_ALREADY_CANCELED));

        assertError(mvc.post().with(csrf()).uri("/api/subscriptions/1/cancel").exchange(), HttpStatus.CONFLICT,
                "SUBSCRIPTION_ALREADY_CANCELED");
    }

    @Test
    @DisplayName("지원하지 않는 메서드와 예상하지 못한 예외도 같은 형식으로 응답한다")
    void commonErrors() {
        given(subscriptionService.findAll()).willThrow(new IllegalStateException("내부 정보"));

        assertError(mvc.delete().with(csrf()).uri("/api/subscriptions/1").exchange(), HttpStatus.METHOD_NOT_ALLOWED,
                "METHOD_NOT_ALLOWED");
        MvcTestResult unexpected = mvc.get().uri("/api/subscriptions").exchange();
        assertError(unexpected, HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR");
        assertThat(unexpected).bodyText().doesNotContain("내부 정보");
    }

    private void assertError(MvcTestResult result, HttpStatus status, String code) {
        assertThat(result).hasStatus(status).bodyJson().extractingPath("$.code").isEqualTo(code);
        assertThat(result).bodyJson().extractingPath("$.instance").isEqualTo(result.getRequest().getRequestURI());
    }

    private MvcTestResult post(String body) {
        return mvc.post().with(csrf()).uri("/api/subscriptions").contentType(MediaType.APPLICATION_JSON).content(body).exchange();
    }

    private static String body(String name, String amount, String cycle, String interval, String startDate) {
        return """
                {"name": %s, "amount": %s, "billingCycle": %s, "cycleInterval": %s, "startDate": %s}
                """.formatted(name, amount, cycle, interval, startDate);
    }

}
