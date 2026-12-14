package com.baekeon.subscriptionmanager.category.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

import java.util.List;

import com.baekeon.subscriptionmanager.category.controller.dto.CategoryRequest;
import com.baekeon.subscriptionmanager.category.controller.dto.CategoryResponse;
import com.baekeon.subscriptionmanager.category.service.CategoryService;
import com.baekeon.subscriptionmanager.global.config.SecurityConfig;
import com.baekeon.subscriptionmanager.global.error.BusinessException;
import com.baekeon.subscriptionmanager.global.error.ErrorCode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@WithMockUser
@Import(SecurityConfig.class)
@WebMvcTest(CategoryController.class)
class CategoryControllerTest {

    @Autowired
    private MockMvcTester mvc;

    @MockitoBean
    private CategoryService categoryService;

    @Test
    @DisplayName("카테고리를 등록하고 조회한다")
    void createAndFindAll() {
        CategoryResponse response = new CategoryResponse(1L, "영상");
        given(categoryService.create(new CategoryRequest("영상"))).willReturn(response);
        given(categoryService.findAll()).willReturn(List.of(response));

        assertThat(post("영상")).hasStatus(HttpStatus.CREATED).bodyJson()
                .isStrictlyEqualTo("{\"id\": 1, \"name\": \"영상\"}");
        assertThat(mvc.get().uri("/api/categories")).hasStatusOk().bodyJson()
                .isStrictlyEqualTo("[{\"id\": 1, \"name\": \"영상\"}]");
    }

    @Test
    @DisplayName("이름이 비었거나 50자를 넘으면 400을 응답한다")
    void validationFailure() {
        for (String name : List.of(" ", "a".repeat(51))) {
            assertThat(post(name)).hasStatus(HttpStatus.BAD_REQUEST).bodyJson()
                    .extractingPath("$.errors[0].field").isEqualTo("name");
        }
    }

    @Test
    @DisplayName("이름이 중복되면 409를 응답한다")
    void duplicatedName() {
        given(categoryService.create(new CategoryRequest("영상")))
                .willThrow(new BusinessException(ErrorCode.CATEGORY_NAME_DUPLICATED));

        assertThat(post("영상")).hasStatus(HttpStatus.CONFLICT).bodyJson()
                .extractingPath("$.code").isEqualTo("CATEGORY_NAME_DUPLICATED");
    }

    private MvcTestResult post(String name) {
        return mvc.post().with(csrf()).uri("/api/categories").contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\": \"%s\"}".formatted(name)).exchange();
    }

}
