package com.baekeon.subscriptionmanager.member.service;

import com.baekeon.subscriptionmanager.global.error.BusinessException;
import com.baekeon.subscriptionmanager.global.error.ErrorCode;
import com.baekeon.subscriptionmanager.member.domain.Member;
import com.baekeon.subscriptionmanager.member.repository.MemberRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/** 로그인한 회원을 알려 준다. */
@Component
@RequiredArgsConstructor
public class CurrentMemberProvider {

    private final MemberRepository memberRepository;

    public Member get() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof LoginMember loginMember)) {
            throw new BusinessException(ErrorCode.UNAUTHENTICATED);
        }
        return memberRepository.findById(loginMember.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.UNAUTHENTICATED));
    }

}
