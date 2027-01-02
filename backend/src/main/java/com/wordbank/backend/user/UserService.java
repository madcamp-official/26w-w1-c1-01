package com.wordbank.backend.user;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class UserService {
    private final UserRepository users;

    // 사용자 ID는 요청 본문에서 받지 않고 Google 세션의 sub로 결정한다.
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public long idOf(OAuth2User principal) {
        String sub = principal == null ? null : principal.getAttribute("sub");
        if (sub == null || sub.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        return users.findByGoogleSub(sub).orElseGet(() -> {
            users.register(sub);
            return users.findByGoogleSub(sub).orElseThrow();
        }).getId();
    }
}
