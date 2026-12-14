package com.baekeon.subscriptionmanager.subscription.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import com.baekeon.subscriptionmanager.category.controller.dto.CategoryRequest;
import com.baekeon.subscriptionmanager.category.controller.dto.CategoryResponse;
import com.baekeon.subscriptionmanager.category.domain.Category;
import com.baekeon.subscriptionmanager.category.service.CategoryService;
import com.baekeon.subscriptionmanager.global.config.JpaConfig;
import com.baekeon.subscriptionmanager.global.error.BusinessException;
import com.baekeon.subscriptionmanager.global.error.ErrorCode;
import com.baekeon.subscriptionmanager.member.domain.Member;
import com.baekeon.subscriptionmanager.member.service.CurrentMemberProvider;
import com.baekeon.subscriptionmanager.member.service.MemberInitializer;
import com.baekeon.subscriptionmanager.subscription.controller.dto.SubscriptionRequest;
import com.baekeon.subscriptionmanager.subscription.controller.dto.SubscriptionResponse;
import com.baekeon.subscriptionmanager.subscription.domain.BillingCycle;
import com.baekeon.subscriptionmanager.subscription.domain.Subscription;
import com.baekeon.subscriptionmanager.subscription.domain.SubscriptionStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.context.annotation.Import;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import({JpaConfig.class, SubscriptionService.class, CategoryService.class, CurrentMemberProvider.class,
        MemberInitializer.class})
class SubscriptionServiceTest {

    @Autowired
    private SubscriptionService subscriptionService;

    @Autowired
    private TestEntityManager entityManager;

    @Autowired
    private CategoryService categoryService;

    @Autowired
    private MemberInitializer memberInitializer;

    @BeforeEach
    void createFixedMember() {
        memberInitializer.run(new DefaultApplicationArguments());
    }

    @Test
    @DisplayName("수정한 내용이 DB에 반영된다")
    void update() {
        Long id = create("넷플릭스", LocalDate.now());

        subscriptionService.update(id, new SubscriptionRequest("유튜브", new BigDecimal("14900"),
                BillingCycle.YEARLY, 2, LocalDate.of(2026, 2, 1), null));

        Subscription found = reload(id);
        assertThat(found.getName()).isEqualTo("유튜브");
        assertThat(found.getAmount()).isEqualByComparingTo("14900");
        assertThat(found.getBillingCycle()).isEqualTo(BillingCycle.YEARLY);
        assertThat(found.getCycleInterval()).isEqualTo(2);
        assertThat(found.getStartDate()).isEqualTo(LocalDate.of(2026, 2, 1));
    }

    @Test
    @DisplayName("해지 상태와 해지일이 DB에 반영된다")
    void cancel() {
        Long id = create("넷플릭스", LocalDate.now());

        SubscriptionResponse response = subscriptionService.cancel(id);

        Subscription found = reload(id);
        assertThat(found.getStatus()).isEqualTo(SubscriptionStatus.CANCELED);
        assertThat(found.getCanceledAt()).isNotNull().isEqualTo(response.canceledAt());
        assertThat(response.nextBillingDate()).isNull();
    }

    @Test
    @DisplayName("목록은 다음 결제일이 가까운 순이고 해지된 구독은 맨 뒤에 온다")
    void findAllOrder() {
        LocalDate today = LocalDate.now();
        Long canceled = create("해지", today.plusDays(1));
        Long later = create("나중", today.plusDays(20));
        Long sooner = create("먼저", today.plusDays(10));
        subscriptionService.cancel(canceled);

        assertThat(subscriptionService.findAll())
                .extracting(SubscriptionResponse::id)
                .containsExactly(sooner, later, canceled);
    }

    @Test
    @DisplayName("없는 구독을 조회하면 예외가 발생한다")
    void notFound() {
        assertThatThrownBy(() -> subscriptionService.findById(-1L))
                .isInstanceOfSatisfying(BusinessException.class,
                        ex -> assertThat(ex.getErrorCode()).isEqualTo(ErrorCode.SUBSCRIPTION_NOT_FOUND));
    }

    @Test
    @DisplayName("카테고리를 지정해 등록하고, 수정할 때 빼면 미분류가 된다")
    void category() {
        Long categoryId = categoryService.create(new CategoryRequest("영상")).id();

        SubscriptionResponse created = subscriptionService.create(request(categoryId));
        assertThat(created.category()).isEqualTo(new CategoryResponse(categoryId, "영상"));
        assertThat(reload(created.id()).getCategory().getId()).isEqualTo(categoryId);

        subscriptionService.update(created.id(), request(null));
        assertThat(reload(created.id()).getCategory()).isNull();
    }

    @Test
    @DisplayName("없거나 다른 회원의 카테고리는 지정할 수 없다")
    void categoryNotFound() {
        Category others = entityManager.persist(Category.builder().member(otherMember()).name("영상").build());

        for (Long categoryId : List.of(-1L, others.getId())) {
            assertThatThrownBy(() -> subscriptionService.create(request(categoryId)))
                    .isInstanceOfSatisfying(BusinessException.class,
                            ex -> assertThat(ex.getErrorCode()).isEqualTo(ErrorCode.CATEGORY_NOT_FOUND));
        }
    }

    @Test
    @DisplayName("다른 회원의 구독은 보이지 않고 수정하거나 해지할 수 없다")
    void othersSubscription() {
        Long id = entityManager.persist(request(null).toEntity(otherMember(), null)).getId();

        assertThat(subscriptionService.findAll()).isEmpty();
        assertThatThrownBy(() -> subscriptionService.findById(id)).isInstanceOf(BusinessException.class);
        assertThatThrownBy(() -> subscriptionService.update(id, request(null))).isInstanceOf(BusinessException.class);
        assertThatThrownBy(() -> subscriptionService.cancel(id)).isInstanceOf(BusinessException.class);
    }

    private Member otherMember() {
        return entityManager.persist(Member.builder().email("other@local").build());
    }

    private SubscriptionRequest request(Long categoryId) {
        return new SubscriptionRequest("넷플릭스", new BigDecimal("13500"), BillingCycle.MONTHLY, 1,
                LocalDate.of(2026, 1, 31), categoryId);
    }

    private Long create(String name, LocalDate startDate) {
        return subscriptionService.create(new SubscriptionRequest(name, new BigDecimal("13500"),
                BillingCycle.MONTHLY, 1, startDate, null)).id();
    }

    private Subscription reload(Long id) {
        entityManager.flush();
        entityManager.clear();
        return entityManager.find(Subscription.class, id);
    }

}
