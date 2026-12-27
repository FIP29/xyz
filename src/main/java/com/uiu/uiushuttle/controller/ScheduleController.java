package com.uiu.uiushuttle.controller;

import com.uiu.uiushuttle.exception.ResourceNotFoundException;
import com.uiu.uiushuttle.model.*;
import com.uiu.uiushuttle.repository.*;
import com.uiu.uiushuttle.service.*;
import com.uiu.uiushuttle.websocket.UpdatesBroadcaster;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.web.bind.annotation.*;
import java.time.LocalTime;
import java.util.*;
import static com.uiu.uiushuttle.model.ScheduleStatus.*;

@RestController
@RequestMapping("/api/schedules")
public class ScheduleController {
    private final ScheduleRepository schedules;
    private final BusRepository buses;
    private final RouteRepository routes;
    private final DriverRepository drivers;
    private final UpdatesBroadcaster events;
    private final Fleet fleet;

    public ScheduleController(ScheduleRepository schedules, BusRepository buses, RouteRepository routes,
                              DriverRepository drivers, UpdatesBroadcaster events, Fleet fleet) {
        this.schedules = schedules;
        this.buses = buses;
        this.routes = routes;
        this.drivers = drivers;
        this.events = events;
        this.fleet = fleet;
    }

    public record Change(@NotNull Long busId, @NotNull Long routeId, @NotNull Long driverId,
                         @NotNull LocalTime arrivalTime, @NotNull LocalTime departureTime,
                         @NotNull ScheduleStatus status, boolean inbound) {}
    public record Status(@NotNull ScheduleStatus status) {}
    public record Timetable(long id, String plate, String route, LocalTime arrivalTime, LocalTime departureTime,
                            ScheduleStatus status, boolean inbound) {}

    @GetMapping
    public List<?> all(HttpServletRequest request) {
        var trips = schedules.findAll();
        if (request.isUserInRole("SUPERVISOR")) return trips;
        return trips.stream().map(s -> new Timetable(s.getId(), s.getBus().getPlateNumber(),
                s.getRoute().getName(), s.getArrivalTime(), s.getDepartureTime(), s.getStatus(), s.isInbound())).toList();
    }

    private Schedule find(Long id) {
        return schedules.findById(id).orElseThrow(() -> new ResourceNotFoundException("Schedule not found"));
    }

    @PostMapping
    public synchronized Schedule create(@Valid @RequestBody Change c) { return save(new Schedule(),c); }

    @PutMapping("/{id}")
    public synchronized Schedule update(@PathVariable long id, @Valid @RequestBody Change c) { return save(find(id),c); }

    @PatchMapping("/{id}/status")
    public synchronized Schedule status(@PathVariable long id, @Valid @RequestBody Status c) {
        Schedule s = find(id);
        if (s.getDriver()==null) throw new IllegalArgumentException("Assign a driver first.");
        return save(s,new Change(s.getBus().getId(), s.getRoute().getId(), s.getDriver().getId(),
                s.getArrivalTime(), s.getDepartureTime(), c.status(), s.isInbound()));
    }

    private Schedule save(Schedule trip, Change c) {
        var bus = buses.findById(c.busId()).orElseThrow(() -> new ResourceNotFoundException("Unknown bus"));
        var route = routes.findById(c.routeId()).orElseThrow(() -> new ResourceNotFoundException("Unknown route"));
        var driver = drivers.findById(c.driverId()).orElseThrow(() -> new ResourceNotFoundException("Unknown driver"));
        if (Network.CAMPUS.equals(route.getName())) throw new IllegalArgumentException("Select a city route.");
        if (c.departureTime().isBefore(c.arrivalTime())) throw new IllegalArgumentException("Departure must follow arrival at the stop.");
        if (c.status()!=SCHEDULED && c.status()!=ARRIVED) {
            if (!route.isActive() || !routes.findByName(Network.CAMPUS).orElseThrow().isActive())
                throw new IllegalArgumentException("Reopen both stops before dispatch.");
            for (var other : schedules.findAll()) {
                if (other.getId().equals(trip.getId()) || other.getStatus()==ARRIVED || other.getStatus()==SCHEDULED) continue;
                if (other.getBus().getId().equals(c.busId()) || (other.getDriver()!=null && other.getDriver().getId().equals(c.driverId())))
                    throw new IllegalArgumentException("This shuttle or driver already has an active trip.");
            }
        }
        long now = System.currentTimeMillis();
        boolean keep = trip.getId()!=null && trip.getRoute().getId().equals(c.routeId()) && trip.isInbound()==c.inbound()
                && (trip.getStatus()==DEPARTED || trip.getStatus()==DELAYED) && (c.status()==DEPARTED || c.status()==DELAYED);
        trip.dispatch(now,keep ? fleet.distance(trip,now) : 0);
        trip.setDriver(driver);
        trip.setBus(bus);
        trip.setRoute(route);
        trip.setArrivalTime(c.arrivalTime());
        trip.setDepartureTime(c.departureTime());
        trip.setInbound(c.inbound());
        trip.setStatus(c.status());
        Schedule saved = schedules.save(trip);
        events.send("SCHEDULE",saved.getId());
        fleet.publish();
        return saved;
    }
}
