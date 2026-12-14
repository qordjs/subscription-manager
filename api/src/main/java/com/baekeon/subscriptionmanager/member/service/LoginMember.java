package com.baekeon.subscriptionmanager.member.service;

import java.util.List;

import com.baekeon.subscriptionmanager.member.domain.Member;
import lombok.Getter;
import org.springframework.security.core.userdetails.User;

/** 세션에 저장하는 로그인 정보. 엔티티 대신 id만 들고 다닌다. */
@Getter
public class LoginMember extends User {

    private final Long id;

    public LoginMember(Member member) {
        super(member.getEmail(), member.getPassword(), List.of());
        this.id = member.getId();
    }

}
