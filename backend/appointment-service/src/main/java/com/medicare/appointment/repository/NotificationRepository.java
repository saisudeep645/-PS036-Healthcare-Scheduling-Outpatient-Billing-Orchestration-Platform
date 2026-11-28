package com.medicare.appointment.repository;

import com.medicare.appointment.model.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findTop30ByUserEmailIgnoreCaseOrderByCreatedAtDesc(String userEmail);

    @Modifying(clearAutomatically = true)
    @Query("update Notification n set n.seen = true where lower(n.userEmail) = lower(:email) and n.seen = false")
    int markAllSeen(@Param("email") String email);
}
