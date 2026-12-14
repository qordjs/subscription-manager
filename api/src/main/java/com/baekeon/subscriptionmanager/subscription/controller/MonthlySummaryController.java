package com.baekeon.subscriptionmanager.subscription.controller;

import java.time.LocalDate;

import com.baekeon.subscriptionmanager.subscription.controller.dto.MonthlySummaryResponse;
import com.baekeon.subscriptionmanager.subscription.service.MonthlySummaryService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class MonthlySummaryController {

    private final MonthlySummaryService monthlySummaryService;

    @GetMapping("/api/subscriptions/monthly-summary")
    public MonthlySummaryResponse getMonthlySummary() {
        return monthlySummaryService.getSummary(LocalDate.now());
    }

}
