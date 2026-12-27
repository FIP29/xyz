package com.uiu.uiushuttle.service;

import java.util.*;
import java.io.IOException;
import org.springframework.core.io.ClassPathResource;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

/** Illustrative WGS84 polylines, ordered from UIU to each terminus. */
@Service
public class Network {
    public static final String CAMPUS = "UIU Campus";
    public record Point(double lon, double lat) {
        public double distance(Point b) {
            return Math.hypot((lon-b.lon)*101900, (lat-b.lat)*110750);
        }
        Point towards(Point b, double t) {
            return new Point(lon+(b.lon-lon)*t, lat+(b.lat-lat)*t);
        }
    }
    private final Map<String,List<Point>> paths = new LinkedHashMap<>();
    public Map<String,List<Point>> paths() { return paths; }

    public Network(ObjectMapper json) throws IOException {
        // OSRM sample directions. Keep the data local so GPS never relies on an external routing service.
        try (var input = new ClassPathResource("routes.json").getInputStream()) {
            var routes = json.readValue(input, new TypeReference<LinkedHashMap<String, List<double[]>>>() {});
            routes.forEach((name, pairs) -> paths.put(name,
                    pairs.stream().map(p -> new Point(p[0], p[1])).toList()));
        }
    }

    public double length(String route) {
        List<Point> points = paths.get(route);
        double length = 0;
        for (int i=1; i<points.size(); i++) length += points.get(i-1).distance(points.get(i));
        return length;
    }

    public Point sample(String route, double meters) {
        var points = paths.get(route);
        for (int i=1; i<points.size(); i++) {
            var start = points.get(i-1);
            var end = points.get(i);
            double leg = start.distance(end);
            if (meters <= leg) return start.towards(end, Math.max(0, meters / leg));
            meters -= leg;
        }
        return points.get(points.size()-1);
    }
}
