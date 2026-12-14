package com.baekeon.subscriptionmanager.category.service;

import java.util.List;

import com.baekeon.subscriptionmanager.category.controller.dto.CategoryRequest;
import com.baekeon.subscriptionmanager.category.controller.dto.CategoryResponse;
import com.baekeon.subscriptionmanager.category.domain.Category;
import com.baekeon.subscriptionmanager.category.repository.CategoryRepository;
import com.baekeon.subscriptionmanager.global.error.BusinessException;
import com.baekeon.subscriptionmanager.global.error.ErrorCode;
import com.baekeon.subscriptionmanager.member.domain.Member;
import com.baekeon.subscriptionmanager.member.service.CurrentMemberProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final CurrentMemberProvider currentMemberProvider;

    @Transactional
    public CategoryResponse create(CategoryRequest request) {
        Member member = currentMemberProvider.get();
        String name = request.name().strip();
        if (categoryRepository.existsByMemberIdAndName(member.getId(), name)) {
            throw new BusinessException(ErrorCode.CATEGORY_NAME_DUPLICATED);
        }
        Category category = categoryRepository.save(Category.builder().member(member).name(name).build());
        return CategoryResponse.from(category);
    }

    public List<CategoryResponse> findAll() {
        return categoryRepository.findAllByMemberIdOrderByName(currentMemberProvider.get().getId()).stream()
                .map(CategoryResponse::from)
                .toList();
    }

}
