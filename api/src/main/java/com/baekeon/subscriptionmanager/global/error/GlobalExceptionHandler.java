package com.baekeon.subscriptionmanager.global.error;

import java.net.URI;
import java.util.List;

import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.ServletWebRequest;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/** 모든 에러를 ProblemDetail + code(+ Validation 실패 시 errors) 형식으로 응답한다. */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    @ExceptionHandler(BusinessException.class)
    public ProblemDetail handleBusinessException(BusinessException ex, WebRequest request) {
        return problemDetail(ex.getErrorCode(), request);
    }

    @ExceptionHandler(Exception.class)
    public ProblemDetail handleUnexpectedException(Exception ex, WebRequest request) {
        log.error("처리하지 못한 예외", ex);
        return problemDetail(ErrorCode.INTERNAL_ERROR, request);
    }

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException ex,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        List<FieldErrorResponse> errors = ex.getBindingResult().getFieldErrors().stream()
                .map(error -> new FieldErrorResponse(error.getField(), error.getDefaultMessage()))
                .toList();
        ProblemDetail body = problemDetail(ErrorCode.INVALID_REQUEST, request);
        body.setProperty("errors", errors);
        return super.handleExceptionInternal(ex, body, headers, status, request);
    }

    /** 잘못된 JSON, 405 같은 Spring MVC 기본 예외에도 code를 붙인다. */
    @Override
    protected ResponseEntity<Object> handleExceptionInternal(Exception ex, Object body, HttpHeaders headers,
            HttpStatusCode statusCode, WebRequest request) {
        if (statusCode.isSameCodeAs(HttpStatus.BAD_REQUEST)) {
            return super.handleExceptionInternal(ex, problemDetail(ErrorCode.INVALID_REQUEST, request), headers,
                    statusCode, request);
        }
        if (statusCode.isSameCodeAs(HttpStatus.INTERNAL_SERVER_ERROR)) {
            log.error("처리하지 못한 예외", ex);
            return super.handleExceptionInternal(ex, problemDetail(ErrorCode.INTERNAL_ERROR, request), headers,
                    statusCode, request);
        }
        ResponseEntity<Object> response = super.handleExceptionInternal(ex, body, headers, statusCode, request);
        if (response != null && response.getBody() instanceof ProblemDetail problem) {
            problem.setProperty("code", HttpStatus.valueOf(statusCode.value()).name());
            problem.setInstance(requestUri(request));
        }
        return response;
    }

    private ProblemDetail problemDetail(ErrorCode errorCode, WebRequest request) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(errorCode.getStatus(), errorCode.getMessage());
        problem.setProperty("code", errorCode.name());
        problem.setInstance(requestUri(request));
        return problem;
    }

    private URI requestUri(WebRequest request) {
        return URI.create(((ServletWebRequest) request).getRequest().getRequestURI());
    }

    private record FieldErrorResponse(String field, String message) {
    }

}
