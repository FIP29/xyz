package com.uiu.uiushuttle.model;

import jakarta.persistence.*;
import java.time.LocalTime;

@Entity
@Table(name = "schedules")
public class Schedule {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "bus_id")
    private Bus bus;

    @ManyToOne(optional = false)
    @JoinColumn(name = "route_id")
    private Route route;

    private LocalTime arrivalTime;
    private LocalTime departureTime;

    @Enumerated(EnumType.STRING)
    private ScheduleStatus status = ScheduleStatus.SCHEDULED;

    @ManyToOne
    private Driver driver;
    private boolean inbound;
    private long dispatchedAt;
    private double offsetMeters;

    public Driver getDriver() { return driver; }
    public void setDriver(Driver driver) { this.driver = driver; }
    public boolean isInbound() { return inbound; }
    public void setInbound(boolean inbound) { this.inbound = inbound; }
    public long getDispatchedAt() { return dispatchedAt; }
    public double getOffsetMeters() { return offsetMeters; }
    public void dispatch(long when, double meters) {
        this.dispatchedAt = when;
        this.offsetMeters = meters;
    }

    public Schedule() {}
    public Schedule(Bus bus, Route route, LocalTime arrivalTime, LocalTime departureTime, ScheduleStatus status) {
        this.bus = bus;
        this.route = route;
        this.arrivalTime = arrivalTime;
        this.departureTime = departureTime;
        this.status = status;
    }

    public Long getId() { return id; }
    public Bus getBus() { return bus; }
    public void setBus(Bus bus) { this.bus = bus; }
    public Route getRoute() { return route; }
    public void setRoute(Route route) { this.route = route; }
    public LocalTime getArrivalTime() { return arrivalTime; }
    public void setArrivalTime(LocalTime arrivalTime) { this.arrivalTime = arrivalTime; }
    public LocalTime getDepartureTime() { return departureTime; }
    public void setDepartureTime(LocalTime departureTime) { this.departureTime = departureTime; }
    public ScheduleStatus getStatus() { return status; }
    public void setStatus(ScheduleStatus status) { this.status = status; }
}