package com.baekeon.subscriptionmanager.member.controller;

import com.baekeon.subscriptionmanager.global.error.BusinessException;
import com.baekeon.subscriptionmanager.global.error.ErrorCode;
import com.baekeon.subscriptionmanager.member.controller.dto.LoginRequest;
import com.baekeon.subscriptionmanager.member.controller.dto.MemberResponse;
import com.baekeon.subscriptionmanager.member.controller.dto.SignupRequest;
import com.baekeon.subscriptionmanager.member.service.MemberService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** 로그아웃(POST /api/auth/logout)은 SecurityConfig에서 처리한다. */
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final MemberService memberService;
    private final AuthenticationManager authenticationManager;
    private final SessionAuthenticationStrategy sessionAuthenticationStrategy;
    private final SecurityContextRepository securityContextRepository;

    /** 가입하면 바로 로그인된다. */
    @PostMapping("/signup")
    @ResponseStatus(HttpStatus.CREATED)
    public MemberResponse signup(@Valid @RequestBody SignupRequest request, HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {
        memberService.signup(request);
        return login(request.email(), request.password(), httpRequest, httpResponse);
    }

    @PostMapping("/login")
    public MemberResponse login(@Valid @RequestBody LoginRequest request, HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {
        return login(request.email(), request.password(), httpRequest, httpResponse);
    }

    @GetMapping("/me")
    public MemberResponse me() {
        return memberService.findMe();
    }

    private MemberResponse login(String email, String password, HttpServletRequest request,
            HttpServletResponse response) {
        Authentication authentication;
        try {
            authentication = authenticationManager
                    .authenticate(UsernamePasswordAuthenticationToken.unauthenticated(email, password));
        } catch (BadCredentialsException ex) {
            throw new BusinessException(ErrorCode.LOGIN_FAILED);
        }

        // 로그인 전에 알려진 세션 id와 CSRF 토큰을 이어서 쓰지 못하게 새로 바꾼다
        sessionAuthenticationStrategy.onAuthentication(authentication, request, response);
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, request, response);
        return memberService.findMe();
    }

}
