package com.baekeon.subscriptionmanager.subscription.service;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;

import com.baekeon.subscriptionmanager.category.domain.Category;
import com.baekeon.subscriptionmanager.category.repository.CategoryRepository;
import com.baekeon.subscriptionmanager.global.error.BusinessException;
import com.baekeon.subscriptionmanager.global.error.ErrorCode;
import com.baekeon.subscriptionmanager.member.domain.Member;
import com.baekeon.subscriptionmanager.member.service.CurrentMemberProvider;
import com.baekeon.subscriptionmanager.subscription.controller.dto.SubscriptionRequest;
import com.baekeon.subscriptionmanager.subscription.controller.dto.SubscriptionResponse;
import com.baekeon.subscriptionmanager.subscription.domain.Subscription;
import com.baekeon.subscriptionmanager.subscription.repository.SubscriptionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SubscriptionService {

    /** 다음 결제일이 가까운 순. 다음 결제일이 없는 해지 구독은 맨 뒤. */
    private static final Comparator<SubscriptionResponse> LIST_ORDER = Comparator
            .comparing(SubscriptionResponse::nextBillingDate,
                    Comparator.nullsLast(Comparator.<LocalDate>naturalOrder()))
            .thenComparing(SubscriptionResponse::id);

    private final SubscriptionRepository subscriptionRepository;
    private final CategoryRepository categoryRepository;
    private final CurrentMemberProvider currentMemberProvider;

    @Transactional
    public SubscriptionResponse create(SubscriptionRequest request) {
        Member member = currentMemberProvider.get();
        Category category = getCategory(request.categoryId(), member);
        Subscription subscription = subscriptionRepository.save(request.toEntity(member, category));
        return SubscriptionResponse.of(subscription, LocalDate.now());
    }

    public List<SubscriptionResponse> findAll() {
        LocalDate today = LocalDate.now();
        return subscriptionRepository.findAllByMemberId(currentMemberProvider.get().getId()).stream()
                .map(subscription -> SubscriptionResponse.of(subscription, today))
                .sorted(LIST_ORDER)
                .toList();
    }

    public SubscriptionResponse findById(Long id) {
        return SubscriptionResponse.of(getSubscription(id, currentMemberProvider.get()), LocalDate.now());
    }

    @Transactional
    public SubscriptionResponse update(Long id, SubscriptionRequest request) {
        Member member = currentMemberProvider.get();
        Subscription subscription = getSubscription(id, member);
        subscription.update(getCategory(request.categoryId(), member), request.name(), request.amount(),
                request.billingCycle(), request.cycleInterval(), request.startDate());
        return SubscriptionResponse.of(subscription, LocalDate.now());
    }

    @Transactional
    public SubscriptionResponse cancel(Long id) {
        LocalDate today = LocalDate.now();
        Subscription subscription = getSubscription(id, currentMemberProvider.get());
        subscription.cancel(today);
        return SubscriptionResponse.of(subscription, today);
    }

    private Subscription getSubscription(Long id, Member member) {
        return subscriptionRepository.findByIdAndMemberId(id, member.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.SUBSCRIPTION_NOT_FOUND));
    }

    private Category getCategory(Long categoryId, Member member) {
        if (categoryId == null) {
            return null;
        }
        return categoryRepository.findByIdAndMemberId(categoryId, member.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.CATEGORY_NOT_FOUND));
    }

}
