package com.wordbank.backend.config;

import io.swagger.v3.oas.annotations.enums.SecuritySchemeIn;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@SecurityScheme(
        name = "sessionAuth",
        type = SecuritySchemeType.APIKEY,
        in = SecuritySchemeIn.COOKIE,
        paramName = "JSESSIONID",
        description = "Google OAuth2 로그인으로 생성된 세션 쿠키")
@SecurityScheme(
        name = "csrfToken",
        type = SecuritySchemeType.APIKEY,
        in = SecuritySchemeIn.HEADER,
        paramName = "X-XSRF-TOKEN",
        description = "GET /api/v1/auth/csrf 응답의 token 값을 요청 헤더에 포함")
public class OpenApiConfig {

    @Bean
    public OpenAPI wordbankOpenAPI() {
        return new OpenAPI().info(new Info()
                .title("wordbank")
                .description("용어 탐색, Google OAuth2 인증, 북마크, 학습 진도 및 프롬프트를 제공하는 API")
                .version("v1"));
    }
}
