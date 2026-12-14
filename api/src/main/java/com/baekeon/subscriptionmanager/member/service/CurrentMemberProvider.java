package com.baekeon.subscriptionmanager.member.service;

import com.baekeon.subscriptionmanager.member.domain.Member;
import com.baekeon.subscriptionmanager.member.repository.MemberRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** 요청한 회원을 알려 준다. 인증이 없는 동안은 고정 회원이며, 인증을 붙이면 여기만 바꾼다. */
@Component
@RequiredArgsConstructor
public class CurrentMemberProvider {

    static final String FIXED_MEMBER_EMAIL = "me@local";

    private final MemberRepository memberRepository;

    public Member get() {
        return memberRepository.findByEmail(FIXED_MEMBER_EMAIL)
                .orElseThrow(() -> new IllegalStateException("고정 회원이 없습니다."));
    }

}
