package com.uiu.uiushuttle.model;

import jakarta.persistence.*;
import java.util.HashMap;
import java.util.Map;

/** A physical headcount at one origin, for one destination and direction. */
@Entity
@Table(name = "line_reports")
public class LineReport {
    @Id
    private String lineId;
    @Version
    private Long revision;
    private long observedAt;
    private int waiting;

    @ElementCollection
    @CollectionTable(name = "line_occupancy", joinColumns = @JoinColumn(name = "line_id"))
    @MapKeyColumn(name = "boarding_key")
    @Column(name = "on_board", nullable = false)
    private Map<String, Integer> boarded = new HashMap<>();

    protected LineReport() {}
    public LineReport(String lineId) { this.lineId = lineId; }

    public String id() { return lineId; }
    public long revision() { return revision == null ? -1 : revision; }
    public long observedAt() { return observedAt; }
    public int waiting() { return waiting; }
    public Map<String, Integer> boarded() { return Map.copyOf(boarded); }

    public void record(int waiting, Map<String, Integer> boarded, long now) {
        this.waiting = waiting;
        this.boarded.clear();
        this.boarded.putAll(boarded);
        observedAt = now;
    }
}
