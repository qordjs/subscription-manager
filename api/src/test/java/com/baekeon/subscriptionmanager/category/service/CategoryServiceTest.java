package com.baekeon.subscriptionmanager.category.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.baekeon.subscriptionmanager.category.controller.dto.CategoryRequest;
import com.baekeon.subscriptionmanager.category.controller.dto.CategoryResponse;
import com.baekeon.subscriptionmanager.category.domain.Category;
import com.baekeon.subscriptionmanager.global.config.JpaConfig;
import com.baekeon.subscriptionmanager.global.error.BusinessException;
import com.baekeon.subscriptionmanager.global.error.ErrorCode;
import com.baekeon.subscriptionmanager.member.domain.Member;
import com.baekeon.subscriptionmanager.member.service.CurrentMemberProvider;
import com.baekeon.subscriptionmanager.member.service.MemberInitializer;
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
@Import({JpaConfig.class, CategoryService.class, CurrentMemberProvider.class, MemberInitializer.class})
class CategoryServiceTest {

    @Autowired
    private CategoryService categoryService;

    @Autowired
    private TestEntityManager entityManager;

    @Autowired
    private MemberInitializer memberInitializer;

    @BeforeEach
    void createFixedMember() {
        memberInitializer.run(new DefaultApplicationArguments());
    }

    @Test
    @DisplayName("회원의 카테고리만 이름순으로 조회한다")
    void createAndFindAll() {
        Member other = entityManager.persist(Member.builder().email("other@local").build());
        entityManager.persist(Category.builder().member(other).name("가계").build());
        categoryService.create(new CategoryRequest("업무"));
        categoryService.create(new CategoryRequest(" 영상 "));

        assertThat(categoryService.findAll()).extracting(CategoryResponse::name).containsExactly("업무", "영상");
    }

    @Test
    @DisplayName("같은 이름의 카테고리는 만들 수 없지만 다른 회원의 이름과는 겹쳐도 된다")
    void duplicatedName() {
        Member other = entityManager.persist(Member.builder().email("other@local").build());
        entityManager.persist(Category.builder().member(other).name("영상").build());
        categoryService.create(new CategoryRequest("영상"));

        assertThatThrownBy(() -> categoryService.create(new CategoryRequest("영상 ")))
                .isInstanceOfSatisfying(BusinessException.class,
                        ex -> assertThat(ex.getErrorCode()).isEqualTo(ErrorCode.CATEGORY_NAME_DUPLICATED));
    }

    @Test
    @DisplayName("고정 회원은 여러 번 시작해도 하나만 만든다")
    void fixedMemberIsCreatedOnce() {
        memberInitializer.run(new DefaultApplicationArguments());

        Long count = entityManager.getEntityManager()
                .createQuery("select count(m) from Member m", Long.class).getSingleResult();
        assertThat(count).isEqualTo(1);
    }

}
