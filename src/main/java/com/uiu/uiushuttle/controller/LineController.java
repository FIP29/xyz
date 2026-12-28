package com.uiu.uiushuttle.controller;

import com.uiu.uiushuttle.service.LineService;
import com.uiu.uiushuttle.websocket.UpdatesBroadcaster;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/lines")
public class LineController {
    private final LineService lines;
    private final UpdatesBroadcaster events;

    public LineController(LineService lines, UpdatesBroadcaster events) {
        this.lines = lines;
        this.events = events;
    }

    public record Count(@NotNull Long revision,
                        @NotNull @PositiveOrZero @Digits(integer=5, fraction=0) BigDecimal waiting,
                        @NotNull Map<String, @NotNull @PositiveOrZero @Digits(integer=5, fraction=0) BigDecimal> boarded) {}

    @GetMapping
    public LineService.Board publicBoard() { return lines.board(); }

    @GetMapping("/{routeId}")
    public LineService.Editor editor(@PathVariable long routeId, @RequestParam boolean inbound) {
        return lines.editor(routeId, inbound);
    }

    @PutMapping("/{routeId}")
    public synchronized void update(@PathVariable long routeId, @RequestParam boolean inbound,
                                    @Valid @RequestBody Count count) {
        var boarded = new HashMap<String, Integer>();
        count.boarded().forEach((key, value) -> boarded.put(key, value.intValueExact()));
        lines.record(routeId, inbound, count.revision(), count.waiting().intValueExact(), boarded);
        events.send("LINES", true);
    }
}
