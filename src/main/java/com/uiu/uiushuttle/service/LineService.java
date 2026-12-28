package com.uiu.uiushuttle.service;

import com.uiu.uiushuttle.exception.ResourceNotFoundException;
import com.uiu.uiushuttle.model.*;
import com.uiu.uiushuttle.repository.*;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class LineService {
    public static final long VALID_MILLIS = 10 * 60_000L;
    private final RouteRepository routes;
    private final ScheduleRepository trips;
    private final LineReportRepository reports;

    public LineService(RouteRepository routes, ScheduleRepository trips, LineReportRepository reports) {
        this.routes = routes;
        this.trips = trips;
        this.reports = reports;
    }

    public enum State { CLOSED, UNREPORTED, CHANGED, STALE, NO_BUS, SHORT, FULL, ROOM }
    public record Summary(long routeId, String route, boolean inbound, State state, int busCount, int capacity,
                          Long observedAt, Integer waiting, Integer seatsLeft, Integer surplus, Integer shortage) {}
    public record Board(long serverTime, long validMillis, List<Summary> lines) {}
    public record Coach(String key, String plate, int capacity, Integer boarded) {}
    public record Editor(long revision, Summary line, List<Coach> coaches) {}

    public static String id(long routeId, boolean inbound) {
        return routeId + (inbound ? "-in" : "-out");
    }

    // A coach reused for a later run must not inherit an earlier passenger count.
    public static String key(Schedule trip) {
        return trip.getId() + "-" + trip.getBus().getId() + "-" + trip.getDispatchedAt();
    }

    private static List<Schedule> boarding(List<Schedule> all, long routeId, boolean inbound) {
        return all.stream().filter(t -> t.getStatus() == ScheduleStatus.BOARDING
                && t.getRoute().getId() == routeId && t.isInbound() == inbound)
                .sorted(Comparator.comparing(t -> t.getBus().getPlateNumber())).toList();
    }

    static Summary summarize(Route route, boolean inbound, boolean campusOpen, List<Schedule> buses,
                             LineReport report, long now) {
        int capacity = buses.stream().mapToInt(t -> t.getBus().getCapacity()).sum();
        Long time = report == null ? null : report.observedAt();
        State state;
        Integer waiting = null, seats = null, surplus = null, shortage = null;
        if (!campusOpen || !route.isActive()) state = State.CLOSED;
        else if (report == null) state = State.UNREPORTED;
        else if (now - time >= VALID_MILLIS) state = State.STALE;
        else if (!report.boarded().keySet().equals(buses.stream().map(LineService::key).collect(Collectors.toSet())))
            state = State.CHANGED;
        else {
            waiting = report.waiting();
            seats = capacity - report.boarded().values().stream().mapToInt(Integer::intValue).sum();
            surplus = Math.max(0, seats - waiting);
            shortage = Math.max(0, waiting - seats);
            state = buses.isEmpty() ? State.NO_BUS : shortage > 0 ? State.SHORT : surplus > 0 ? State.ROOM : State.FULL;
        }
        return new Summary(route.getId(), route.getName(), inbound, state, buses.size(), capacity,
                time, waiting, seats, surplus, shortage);
    }

    public Board board() {
        long now = System.currentTimeMillis();
        var all = routes.findAll();
        boolean open = all.stream().anyMatch(r -> Network.CAMPUS.equals(r.getName()) && r.isActive());
        var schedules = trips.findAll();
        var counts = reports.findAll().stream().collect(Collectors.toMap(LineReport::id, Function.identity()));
        var lines = new ArrayList<Summary>();
        for (var route : all) {
            if (Network.CAMPUS.equals(route.getName())) continue;
            for (boolean inbound : new boolean[]{false, true}) {
                var buses = boarding(schedules, route.getId(), inbound);
                lines.add(summarize(route, inbound, open, buses, counts.get(id(route.getId(), inbound)), now));
            }
        }
        return new Board(now, VALID_MILLIS, lines);
    }

    public Editor editor(long routeId, boolean inbound) {
        var route = routes.findById(routeId).filter(r -> !Network.CAMPUS.equals(r.getName()))
                .orElseThrow(() -> new ResourceNotFoundException("Unknown city stop."));
        boolean open = routes.findByName(Network.CAMPUS).orElseThrow().isActive();
        var buses = boarding(trips.findAll(), routeId, inbound);
        var report = reports.findById(id(routeId, inbound)).orElse(null);
        var line = summarize(route, inbound, open, buses, report, System.currentTimeMillis());
        var counts = line.waiting() == null ? Map.<String,Integer>of() : report.boarded();
        var coaches = buses.stream().map(t -> new Coach(key(t), t.getBus().getPlateNumber(),
                t.getBus().getCapacity(), counts.get(key(t)))).toList();
        return new Editor(report == null ? -1 : report.revision(), line, coaches);
    }

    @Transactional
    public void record(long routeId, boolean inbound, long revision, int waiting, Map<String, Integer> boarded) {
        var current = editor(routeId, inbound);
        if (current.line().state() == State.CLOSED) throw new IllegalArgumentException("This stop is closed.");
        if (current.revision() != revision || current.coaches().size() != boarded.size()
                || current.coaches().stream().anyMatch(c -> !boarded.containsKey(c.key())))
            throw new IllegalArgumentException("The line or buses changed. Reopen the counter and check again.");
        for (var coach : current.coaches()) {
            var n = boarded.get(coach.key());
            if (n == null || n < 0 || n > coach.capacity())
                throw new IllegalArgumentException("Onboard count exceeds the allowed range for " + coach.plate());
        }
        String id = id(routeId, inbound);
        var report = reports.findById(id).orElseGet(() -> new LineReport(id));
        report.record(waiting, boarded, System.currentTimeMillis());
        reports.save(report);
    }
}
