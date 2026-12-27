package com.uiu.uiushuttle.repository;

import com.uiu.uiushuttle.model.QueueEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface QueueEntryRepository extends JpaRepository<QueueEntry, Long> {
    List<QueueEntry> findByRouteIdOrderByJoinedAtAscIdAsc(Long routeId);
    long countByRouteId(Long routeId);
    java.util.Optional<QueueEntry> findByStudentId(String studentId);
}