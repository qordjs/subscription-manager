package com.baekeon.subscriptionmanager.member.service;

import com.baekeon.subscriptionmanager.member.domain.Member;
import com.baekeon.subscriptionmanager.member.repository.MemberRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** 애플리케이션을 시작할 때 고정 회원이 없으면 만든다. */
@Component
@RequiredArgsConstructor
public class MemberInitializer implements ApplicationRunner {

    private final MemberRepository memberRepository;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (memberRepository.findByEmail(CurrentMemberProvider.FIXED_MEMBER_EMAIL).isEmpty()) {
            memberRepository.save(Member.builder().email(CurrentMemberProvider.FIXED_MEMBER_EMAIL).build());
        }
    }

}
