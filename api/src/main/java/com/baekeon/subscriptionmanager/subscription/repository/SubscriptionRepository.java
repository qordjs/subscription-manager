package com.baekeon.subscriptionmanager.subscription.repository;

import java.util.List;
import java.util.Optional;

import com.baekeon.subscriptionmanager.subscription.domain.Subscription;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface SubscriptionRepository extends JpaRepository<Subscription, Long> {

    /** 카테고리를 함께 조회해 N+1을 막는다. 미분류 구독이 빠지지 않도록 left join을 쓴다. */
    @Query("select s from Subscription s left join fetch s.category where s.member.id = :memberId")
    List<Subscription> findAllByMemberId(Long memberId);

    Optional<Subscription> findByIdAndMemberId(Long id, Long memberId);

}
