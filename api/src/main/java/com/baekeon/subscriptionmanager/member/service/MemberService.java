package com.baekeon.subscriptionmanager.member.service;

import com.baekeon.subscriptionmanager.global.error.BusinessException;
import com.baekeon.subscriptionmanager.global.error.ErrorCode;
import com.baekeon.subscriptionmanager.member.controller.dto.MemberResponse;
import com.baekeon.subscriptionmanager.member.controller.dto.SignupRequest;
import com.baekeon.subscriptionmanager.member.domain.Member;
import com.baekeon.subscriptionmanager.member.repository.MemberRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MemberService {

    private final MemberRepository memberRepository;
    private final PasswordEncoder passwordEncoder;
    private final CurrentMemberProvider currentMemberProvider;

    @Transactional
    public void signup(SignupRequest request) {
        if (memberRepository.existsByEmail(Member.normalizeEmail(request.email()))) {
            throw new BusinessException(ErrorCode.EMAIL_DUPLICATED);
        }
        memberRepository.save(Member.builder()
                .email(request.email())
                .password(passwordEncoder.encode(request.password()))
                .build());
    }

    public MemberResponse findMe() {
        return MemberResponse.from(currentMemberProvider.get());
    }

}
