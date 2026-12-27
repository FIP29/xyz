package com.uiu.uiushuttle.model;

import jakarta.persistence.*;

@Entity
@Table(name = "routes")
public class Route {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String name;

    @Enumerated(EnumType.STRING)
    private Difficulty difficulty;

    @Enumerated(EnumType.STRING)
    private Traffic traffic = Traffic.LIGHT;
    private boolean active = true;
    public Traffic getTraffic() { return traffic; }
    public void setTraffic(Traffic traffic) { this.traffic = traffic; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }

    public Route() {}
    public Route(String name, Difficulty difficulty) {
        this.name = name;
        this.difficulty = difficulty;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public Difficulty getDifficulty() { return difficulty; }
    public void setDifficulty(Difficulty difficulty) { this.difficulty = difficulty; }
}