package com.baekeon.subscriptionmanager.member.repository;

import java.util.Optional;

import com.baekeon.subscriptionmanager.member.domain.Member;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MemberRepository extends JpaRepository<Member, Long> {

    Optional<Member> findByEmail(String email);

    boolean existsByEmail(String email);

}
