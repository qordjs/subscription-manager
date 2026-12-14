package com.baekeon.subscriptionmanager.member;

import com.baekeon.subscriptionmanager.member.domain.Member;
import com.baekeon.subscriptionmanager.member.service.LoginMember;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

/** 서비스 테스트에서 저장된 회원으로 로그인한 상태를 만든다. 끝나면 logout()으로 비운다. */
public final class TestLogin {

    private TestLogin() {
    }

    public static void login(Member member) {
        LoginMember principal = new LoginMember(member);
        SecurityContextHolder.getContext().setAuthentication(
                UsernamePasswordAuthenticationToken.authenticated(principal, null, principal.getAuthorities()));
    }

    public static void logout() {
        SecurityContextHolder.clearContext();
    }

}
