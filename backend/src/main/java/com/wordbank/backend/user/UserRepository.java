package com.wordbank.backend.user;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByGoogleSub(String googleSub);

    @Modifying
    @Query(value = "INSERT INTO users (google_sub) VALUES (?1) ON DUPLICATE KEY UPDATE id = id",
           nativeQuery = true)
    void register(String sub);
}
