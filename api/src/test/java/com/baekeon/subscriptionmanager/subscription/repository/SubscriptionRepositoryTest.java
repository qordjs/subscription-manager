package com.baekeon.subscriptionmanager.subscription.repository;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import com.baekeon.subscriptionmanager.category.domain.Category;
import com.baekeon.subscriptionmanager.global.config.JpaConfig;
import com.baekeon.subscriptionmanager.member.domain.Member;
import com.baekeon.subscriptionmanager.subscription.domain.BillingCycle;
import com.baekeon.subscriptionmanager.subscription.domain.Subscription;
import com.baekeon.subscriptionmanager.subscription.domain.SubscriptionStatus;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.context.annotation.Import;

@DataJpaTest(properties = "spring.jpa.properties.hibernate.generate_statistics=true")
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE) // 테스트 yaml의 PostgreSQL 호환 모드를 쓴다
@Import(JpaConfig.class)
class SubscriptionRepositoryTest {

    @Autowired
    private SubscriptionRepository subscriptionRepository;

    @Autowired
    private TestEntityManager entityManager;

    @Test
    @DisplayName("구독을 저장하고 다시 조회한다")
    void saveAndFind() {
        Member member = entityManager.persist(Member.builder().email("repository-test@local").password("password").build());
        Subscription saved = subscriptionRepository.save(Subscription.builder()
                .member(member)
                .name("넷플릭스")
                .amount(new BigDecimal("13500"))
                .billingCycle(BillingCycle.MONTHLY)
                .cycleInterval(1)
                .startDate(LocalDate.of(2026, 1, 31))
                .build());
        entityManager.flush();
        entityManager.clear();

        Subscription found = subscriptionRepository.findById(saved.getId()).orElseThrow();

        assertThat(found).isNotSameAs(saved);
        assertThat(found.getName()).isEqualTo("넷플릭스");
        assertThat(found.getAmount()).isEqualByComparingTo("13500");
        assertThat(found.getBillingCycle()).isEqualTo(BillingCycle.MONTHLY);
        assertThat(found.getCycleInterval()).isEqualTo(1);
        assertThat(found.getStartDate()).isEqualTo(LocalDate.of(2026, 1, 31));
        assertThat(found.getStatus()).isEqualTo(SubscriptionStatus.ACTIVE);
        assertThat(found.getCanceledAt()).isNull();
        assertThat(found.getCreatedAt()).isNotNull();
        assertThat(found.getUpdatedAt()).isNotNull();
    }

    @Test
    @DisplayName("회원의 구독만 카테고리와 함께 쿼리 한 번으로 조회하고 미분류 구독도 포함한다")
    void findAllWithCategoryInSingleQuery() {
        Member member = entityManager.persist(Member.builder().email("repository-test@local").password("password").build());
        Member other = entityManager.persist(Member.builder().email("other@local").password("password").build());
        for (String name : List.of("영상", "음악", "업무")) {
            persist(member, entityManager.persist(Category.builder().member(member).name(name).build()));
        }
        persist(member, null);
        persist(other, null);
        entityManager.flush();
        entityManager.clear();
        Statistics statistics = entityManager.getEntityManager().getEntityManagerFactory()
                .unwrap(SessionFactory.class).getStatistics();
        statistics.clear();

        List<String> categoryNames = subscriptionRepository.findAllByMemberId(member.getId()).stream()
                .map(subscription -> subscription.getCategory() == null ? "미분류" : subscription.getCategory().getName())
                .toList();

        assertThat(categoryNames).containsExactlyInAnyOrder("영상", "음악", "업무", "미분류");
        assertThat(statistics.getPrepareStatementCount()).isEqualTo(1);
    }

    private void persist(Member member, Category category) {
        entityManager.persist(Subscription.builder()
                .member(member)
                .category(category)
                .name("구독")
                .amount(new BigDecimal("1000"))
                .billingCycle(BillingCycle.MONTHLY)
                .cycleInterval(1)
                .startDate(LocalDate.of(2026, 1, 1))
                .build());
    }

}
