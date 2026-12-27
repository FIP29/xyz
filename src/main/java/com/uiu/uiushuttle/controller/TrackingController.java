package com.uiu.uiushuttle.controller;

import com.uiu.uiushuttle.service.*;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api")
public record TrackingController(Fleet fleet, Network network) {
    @GetMapping("/feed")
    public List<Fleet.Signal> feed() { return fleet.positions().stream().map(Fleet.Signal::publicView).toList(); }

    @GetMapping("/positions")
    public List<Fleet.Signal> positions() { return fleet.positions(); }

    @GetMapping("/network")
    public Map<String,List<Network.Point>> geometry() { return network.paths(); }
}
