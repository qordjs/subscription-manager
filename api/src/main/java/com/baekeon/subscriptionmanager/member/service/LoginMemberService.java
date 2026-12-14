package com.baekeon.subscriptionmanager.member.service;

import com.baekeon.subscriptionmanager.member.domain.Member;
import com.baekeon.subscriptionmanager.member.repository.MemberRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Spring Security가 로그인할 때 이메일로 회원을 찾는 데 쓴다. */
@Service
@RequiredArgsConstructor
public class LoginMemberService implements UserDetailsService {

    private final MemberRepository memberRepository;

    @Override
    @Transactional(readOnly = true)
    public LoginMember loadUserByUsername(String email) {
        return memberRepository.findByEmail(Member.normalizeEmail(email))
                .map(LoginMember::new)
                .orElseThrow(() -> new UsernameNotFoundException("가입하지 않은 이메일"));
    }

}
