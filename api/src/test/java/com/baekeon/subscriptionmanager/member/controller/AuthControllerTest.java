package com.baekeon.subscriptionmanager.member.controller;

import static org.assertj.core.api.Assertions.assertThat;

import com.baekeon.subscriptionmanager.member.domain.Member;
import com.baekeon.subscriptionmanager.member.repository.MemberRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

/** 화면과 같은 방식으로 쿠키의 CSRF 토큰을 헤더에 담아 보낸다. */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class AuthControllerTest {

    private static final String PASSWORD = "password1!";

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private MemberRepository memberRepository;

    @Test
    @DisplayName("가입하면 바로 로그인되고 비밀번호는 암호화해 저장한다")
    void signup() {
        MvcTestResult result = signup("Me@Example.com");

        assertThat(result).hasStatus(HttpStatus.CREATED).bodyJson().extractingPath("$.email")
                .isEqualTo("me@example.com");
        assertThat(result).bodyText().doesNotContain("password");
        assertThat(get("/api/auth/me", session(result))).hasStatusOk().bodyJson().extractingPath("$.email")
                .isEqualTo("me@example.com");
        Member member = memberRepository.findByEmail("me@example.com").orElseThrow();
        assertThat(member.getPassword()).startsWith("{bcrypt}").doesNotContain(PASSWORD);
    }

    @Test
    @DisplayName("대소문자만 다른 이메일로 다시 가입할 수 없다")
    void duplicatedEmail() {
        signup("me@example.com");

        assertError(signup("ME@example.com"), HttpStatus.CONFLICT, "EMAIL_DUPLICATED");
    }

    @ParameterizedTest(name = "{0}, {1}")
    @CsvSource({
            "me, password1!, email",
            "'', password1!, email",
            "me@example.com, short1!, password",
            "me@example.com, 비밀번호비밀번호, password",
    })
    @DisplayName("이메일이나 비밀번호 형식이 잘못되면 400을 응답한다")
    void signupValidation(String email, String password, String field) {
        assertThat(post("/api/auth/signup", body(email, password), null)).hasStatus(HttpStatus.BAD_REQUEST)
                .bodyJson().extractingPath("$.errors[0].field").isEqualTo(field);
    }

    @Test
    @DisplayName("비밀번호 길이는 64자까지 허용한다")
    void longestPassword() {
        assertThat(post("/api/auth/signup", body("max@example.com", "a".repeat(64)), null))
                .hasStatus(HttpStatus.CREATED);
        assertThat(post("/api/auth/signup", body("over@example.com", "a".repeat(65)), null))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    @DisplayName("로그인하면 세션 id가 바뀌고, 로그아웃하면 그 세션을 쓸 수 없다")
    void loginAndLogout() {
        signup("me@example.com");
        MockHttpSession before = new MockHttpSession();
        String oldId = before.getId();

        MvcTestResult login = post("/api/auth/login", body(" ME@example.com", PASSWORD), before);

        assertThat(login).hasStatusOk();
        MockHttpSession session = session(login);
        assertThat(session.getId()).isNotEqualTo(oldId);
        assertThat(post("/api/auth/logout", "", session)).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(session.isInvalid()).isTrue();
    }

    @Test
    @DisplayName("이메일이 없을 때와 비밀번호가 틀릴 때 같은 에러를 응답한다")
    void loginFailure() {
        signup("me@example.com");

        assertError(post("/api/auth/login", body("me@example.com", "wrong-password"), null), HttpStatus.UNAUTHORIZED,
                "LOGIN_FAILED");
        assertError(post("/api/auth/login", body("none@example.com", PASSWORD), null), HttpStatus.UNAUTHORIZED,
                "LOGIN_FAILED");
    }

    @ParameterizedTest
    @ValueSource(strings = {"/api/auth/me", "/api/subscriptions", "/api/subscriptions/monthly-summary",
            "/api/categories"})
    @DisplayName("로그인하지 않으면 401을 응답하고 세션을 만들지 않는다")
    void unauthenticated(String uri) {
        MvcTestResult result = mvc.get().uri(uri).exchange();

        assertError(result, HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED");
        assertThat(result).bodyJson().extractingPath("$.instance").isEqualTo(uri);
        assertThat(result.getRequest().getSession(false)).isNull();
    }

    @Test
    @DisplayName("CSRF 토큰이 없으면 403을 응답한다")
    void withoutCsrfToken() {
        MvcTestResult result = mvc.post().uri("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(body("me@example.com", PASSWORD)).exchange();

        assertError(result, HttpStatus.FORBIDDEN, "ACCESS_DENIED");
    }

    @Test
    @DisplayName("다른 회원의 구독과 카테고리는 보이지 않는다")
    void otherMembersData() {
        MockHttpSession mine = session(signup("me@example.com"));
        MockHttpSession others = session(signup("other@example.com"));
        assertThat(post("/api/categories", "{\"name\": \"영상\"}", others)).hasStatus(HttpStatus.CREATED);

        assertThat(get("/api/categories", others)).bodyJson().extractingPath("$.length()").isEqualTo(1);
        assertThat(get("/api/categories", mine)).bodyJson().extractingPath("$.length()").isEqualTo(0);
    }

    @Test
    @DisplayName("API 문서는 로그인 없이 볼 수 있다")
    void apiDocs() {
        assertThat(mvc.get().uri("/v3/api-docs")).hasStatusOk();
    }

    private MvcTestResult signup(String email) {
        return post("/api/auth/signup", body(email, PASSWORD), null);
    }

    private MvcTestResult get(String uri, MockHttpSession session) {
        return mvc.get().uri(uri).session(session).exchange();
    }

    private MvcTestResult post(String uri, String body, MockHttpSession session) {
        Cookie csrf = mvc.get().uri("/api/auth/me").exchange().getResponse().getCookie("XSRF-TOKEN");
        var request = mvc.post().uri(uri).contentType(MediaType.APPLICATION_JSON).content(body)
                .cookie(csrf).header("X-XSRF-TOKEN", csrf.getValue());
        if (session != null) {
            // 브라우저가 세션 쿠키를 보낸 것과 같은 상태로 만든다
            request.session(session).with(mockRequest -> {
                mockRequest.setRequestedSessionId(session.getId());
                return mockRequest;
            });
        }
        return request.exchange();
    }

    private static MockHttpSession session(MvcTestResult result) {
        return (MockHttpSession) result.getRequest().getSession(false);
    }

    private static String body(String email, String password) {
        return "{\"email\": \"%s\", \"password\": \"%s\"}".formatted(email, password);
    }

    private static void assertError(MvcTestResult result, HttpStatus status, String code) {
        assertThat(result).hasStatus(status).bodyJson().extractingPath("$.code").isEqualTo(code);
    }

}
