package com.uiu.uiushuttle.service;

import com.uiu.uiushuttle.exception.*;
import com.uiu.uiushuttle.model.QueueEntry;
import com.uiu.uiushuttle.repository.*;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class QueueService {
    private final QueueEntryRepository queue;
    private final RouteRepository routes;
    public QueueService(QueueEntryRepository queue, RouteRepository routes) {
        this.queue = queue;
        this.routes = routes;
    }

    @Transactional
    public QueueEntry join(String student, Long id) {
        var route = routes.findById(id).orElseThrow(() -> new ResourceNotFoundException("Unknown stop"));
        if (!route.isActive()) throw new IllegalArgumentException("This stop is closed.");
        var entry = queue.findByStudentId(student);
        if (entry.isPresent()) {
            if (entry.get().getRoute().getId().equals(id)) return entry.get();
            queue.delete(entry.get());
            queue.flush();
        }
        return queue.save(new QueueEntry("Student",student,route));
    }

    @Transactional
    public void leave(String student) { queue.findByStudentId(student).ifPresent(queue::delete); }

    @Transactional
    public void boardNext(Long routeId) {
        var entries = queue.findByRouteIdOrderByJoinedAtAscIdAsc(routeId);
        if (entries.isEmpty()) throw new QueueUnderflowException("Nobody is waiting here.");
        queue.delete(entries.get(0));
    }

    public Map<String,Object> mine(String student) {
        var me = queue.findByStudentId(student);
        if (me.isEmpty()) return Map.of();
        Long id = me.get().getRoute().getId();
        var ids = queue.findByRouteIdOrderByJoinedAtAscIdAsc(id).stream().map(QueueEntry::getId).toList();
        return Map.of("routeId",id,"position",ids.indexOf(me.get().getId())+1,"count",ids.size());
    }

    public long count(Long id) { return queue.countByRouteId(id); }
}
