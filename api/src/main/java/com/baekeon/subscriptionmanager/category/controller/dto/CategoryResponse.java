package com.baekeon.subscriptionmanager.category.controller.dto;

import com.baekeon.subscriptionmanager.category.domain.Category;

public record CategoryResponse(Long id, String name) {

    public static CategoryResponse from(Category category) {
        return new CategoryResponse(category.getId(), category.getName());
    }

}
