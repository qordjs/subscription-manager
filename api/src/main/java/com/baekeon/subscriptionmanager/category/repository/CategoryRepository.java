package com.baekeon.subscriptionmanager.category.repository;

import java.util.List;
import java.util.Optional;

import com.baekeon.subscriptionmanager.category.domain.Category;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoryRepository extends JpaRepository<Category, Long> {

    List<Category> findAllByMemberIdOrderByName(Long memberId);

    Optional<Category> findByIdAndMemberId(Long id, Long memberId);

    boolean existsByMemberIdAndName(Long memberId, String name);

}
