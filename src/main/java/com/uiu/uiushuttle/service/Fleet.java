package com.uiu.uiushuttle.service;

import com.uiu.uiushuttle.model.*;
import com.uiu.uiushuttle.repository.ScheduleRepository;
import com.uiu.uiushuttle.websocket.UpdatesBroadcaster;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import java.util.*;
import static com.uiu.uiushuttle.model.ScheduleStatus.*;

@Service
public class Fleet {
    private final ScheduleRepository schedules;
    private final Network network;
    private final SimpMessagingTemplate socket;
    private final UpdatesBroadcaster events;

    public Fleet(ScheduleRepository schedules, Network network, SimpMessagingTemplate socket, UpdatesBroadcaster events) {
        this.schedules = schedules;
        this.network = network;
        this.socket = socket;
        this.events = events;
    }

    public record Signal(long id, String plate, String route, ScheduleStatus status, boolean inbound,
                         String location, int minutes, double gateMeters, double lon, double lat, double bearing) {
        // The visitor view only exposes an approximate 100 m area outside campus.
        public Signal publicView() {
            return new Signal(id,plate,route,status,inbound,location,minutes,Math.round(gateMeters/100)*100,
                    Math.round(lon*1000)/1000., Math.round(lat*1000)/1000., 0);
        }
    }

    public double speed(Schedule s) {
        return switch(s.getRoute().getTraffic()) {
            case LIGHT -> 8;
            case MODERATE -> 6;
            case HEAVY -> 3;
        };
    }

    public double distance(Schedule s, long now) {
        if (s.getStatus() != DEPARTED) return s.getOffsetMeters();
        return s.getOffsetMeters() + speed(s)*Math.max(0, now-s.getDispatchedAt())/1000.;
    }

    public Signal signal(Schedule s, long now) {
        String name = s.getRoute().getName();
        double length = network.length(name);
        // Dispatched demo buses make successive outbound and inbound runs.
        double travelled = distance(s,now) % (2*length);
        boolean back = travelled >= length;
        boolean inbound = s.isInbound() ^ back;
        double leg = back ? travelled-length : travelled;
        if (s.getStatus() == ARRIVED) leg = length;
        double fromGate = inbound ? length-leg : leg;
        var pos = network.sample(name,fromGate);
        var ahead = network.sample(name,fromGate+(inbound ? -5 : 5));
        double heading = Math.toDegrees(Math.atan2((ahead.lon()-pos.lon())*101900, (ahead.lat()-pos.lat())*110750));
        String location = fromGate < 75 ? "UIU Main Gate" : fromGate < 390 ? "UIU Road"
                : length-fromGate < 95 ? name : length-fromGate < 900 ? "Near " + name
                : pos.lat() > 23.795 && pos.lat() < 23.801 && pos.lon() > 90.419 ? "Madani Avenue"
                : pos.lon() > 90.42 && pos.lon() < 90.43 && pos.lat() > 23.764 && pos.lat() < 23.795 ? "Badda"
                : (inbound ? "From " : "Toward ") + name;
        int minutes = (int)Math.ceil((length-leg)/speed(s)/60.);
        return new Signal(s.getId(),s.getBus().getPlateNumber(),name,s.getStatus(),inbound,
                location,minutes,fromGate,pos.lon(),pos.lat(),heading);
    }

    public List<Signal> positions() {
        long now = System.currentTimeMillis();
        // A completed service stays visible until the coach is assigned to another active trip.
        Map<Long,Schedule> current = new HashMap<>();
        for (Schedule trip : schedules.findAll()) {
            if (trip.getStatus() == SCHEDULED) continue;
            current.merge(trip.getBus().getId(),trip,(a,b) -> {
                if (a.getStatus() != ARRIVED) return a;
                if (b.getStatus() != ARRIVED) return b;
                return a.getDispatchedAt() > b.getDispatchedAt() ? a : b;
            });
        }
        return current.values().stream()
                .sorted(Comparator.comparing(Schedule::getId))
                .map(s -> signal(s,now)).toList();
    }

    @Scheduled(fixedDelay=2000, initialDelay=3500)
    public void publish() {
        var all = positions();
        events.send("FLEET",all.stream().map(Signal::publicView).toList());
        socket.convertAndSend("/topic/gps",all);
    }
}
