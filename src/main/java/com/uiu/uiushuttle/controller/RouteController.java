package com.uiu.uiushuttle.controller;

import com.uiu.uiushuttle.model.*;
import com.uiu.uiushuttle.repository.*;
import com.uiu.uiushuttle.exception.ResourceNotFoundException;
import com.uiu.uiushuttle.service.Fleet;
import com.uiu.uiushuttle.websocket.UpdatesBroadcaster;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/routes")
public class RouteController {
    private final RouteRepository routes;
    private final ScheduleRepository trips;
    private final UpdatesBroadcaster events;
    private final Fleet fleet;

    public RouteController(RouteRepository routes, ScheduleRepository trips, UpdatesBroadcaster events, Fleet fleet) {
        this.routes = routes;
        this.trips = trips;
        this.events = events;
        this.fleet = fleet;
    }
    @GetMapping
    public List<Route> all() { return routes.findAll(); }

    public record Stop(boolean active, @NotNull Traffic traffic) {}
    @PutMapping("/{id}")
    public synchronized Route update(@PathVariable long id, @Valid @RequestBody Stop stop) {
        var route = routes.findById(id).orElseThrow(() -> new ResourceNotFoundException("Unknown stop"));
        long now = System.currentTimeMillis();
        var moving = trips.findAll().stream().filter(s -> s.getRoute().getId()==id && s.getStatus()==ScheduleStatus.DEPARTED).toList();
        // Anchor the current position before applying a new speed.
        moving.forEach(s -> s.dispatch(now,fleet.distance(s,now)));
        trips.saveAll(moving);
        route.setActive(stop.active());
        route.setTraffic(stop.traffic());
        var result = routes.save(route);
        events.send("STOPS",id);
        fleet.publish();
        return result;
    }
}
