package com.uiu.uiushuttle.controller;

import com.uiu.uiushuttle.service.QueueService;
import com.uiu.uiushuttle.repository.RouteRepository;
import com.uiu.uiushuttle.websocket.UpdatesBroadcaster;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.web.bind.annotation.*;
import java.security.Principal;
import java.util.*;

@RestController
@RequestMapping("/api/queue")
public class QueueController {
    private final QueueService queue;
    private final RouteRepository routes;
    private final UpdatesBroadcaster events;
    public QueueController(QueueService queue, RouteRepository routes, UpdatesBroadcaster events) {
        this.queue = queue;
        this.routes = routes;
        this.events = events;
    }
    public record Join(@NotNull Long routeId) {}

    @GetMapping("/me")
    public Map<String,Object> mine(Principal user) { return queue.mine(user.getName()); }

    @PostMapping("/join")
    public synchronized Map<String,Object> join(Principal user, @Valid @RequestBody Join request) {
        queue.join(user.getName(),request.routeId());
        events.send("QUEUE", true);
        return mine(user);
    }
    @DeleteMapping("/me")
    public synchronized void leave(Principal user) {
        queue.leave(user.getName());
        events.send("QUEUE", true);
    }
    @GetMapping("/counts")
    public Map<Long,Long> counts() {
        Map<Long,Long> counts = new HashMap<>();
        routes.findAll().forEach(r -> counts.put(r.getId(),queue.count(r.getId())));
        return counts;
    }
    @GetMapping("/{routeId}/count")
    public Map<String,Object> count(@PathVariable Long routeId) {
        return Map.of("routeId",routeId,"count",queue.count(routeId));
    }
    @PostMapping("/board/{routeId}")
    public synchronized void board(@PathVariable Long routeId) {
        queue.boardNext(routeId);
        events.send("QUEUE",true);
    }
}
