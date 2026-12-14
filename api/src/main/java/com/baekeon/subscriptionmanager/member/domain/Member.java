package com.baekeon.subscriptionmanager.member.domain;

import java.util.Locale;

import com.baekeon.subscriptionmanager.global.domain.BaseTimeEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Member extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String email;

    /** 암호화한 비밀번호. */
    @Column(nullable = false)
    private String password;

    @Builder
    private Member(String email, String password) {
        this.email = normalizeEmail(email);
        this.password = password;
    }

    /** 대소문자만 다른 이메일은 같은 이메일로 본다. */
    public static String normalizeEmail(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }

}
