package com.uiu.uiushuttle;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.uiu.uiushuttle.repository.*;
import com.uiu.uiushuttle.model.*;
import java.util.Map;
import java.util.HashMap;
import java.util.ArrayList;
import java.time.LocalTime;
import org.springframework.transaction.annotation.Transactional;
import com.uiu.uiushuttle.service.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class UiuShuttleApplicationTests {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired ScheduleRepository trips;
    @Autowired RouteRepository routes;
    @Autowired Fleet fleet;
    @Autowired Network network;

    MockHttpServletRequestBuilder secure(MockHttpServletRequestBuilder action, MockHttpSession session) throws Exception {
        var info = mvc.perform(get("/api/session").session(session)).andReturn().getResponse().getContentAsString();
        return action.session(session).header("X-CSRF-TOKEN",mapper.readTree(info).get("csrf").asText());
    }

    MockHttpSession signIn(String name) throws Exception {
        var session = new MockHttpSession();
        mvc.perform(secure(post("/api/login"),session).param("username",name)
               .param("password",name.equals("admin")?"admin123":"student123")).andExpect(status().isNoContent());
        return session;
    }

    @Test
    void publicFeedAndPrivateOperations() throws Exception {
        mvc.perform(get("/api/feed")).andExpect(status().isOk()).andExpect(jsonPath("$[0].plate").exists())
                .andExpect(jsonPath("$[0].driver").doesNotExist());
        for (String path : new String[]{"schedules","positions","drivers","queue/counts","routes"})
            mvc.perform(get("/api/"+path)).andExpect(status().isUnauthorized());
        mvc.perform(secure(post("/api/login"),new MockHttpSession()).param("username","999999999")
                .param("password","wrong")).andExpect(status().isUnauthorized());
        var student = signIn("011231001");
        mvc.perform(get("/api/schedules").session(student)).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].driver").doesNotExist());
        mvc.perform(get("/api/positions").session(student)).andExpect(status().isOk());
        mvc.perform(get("/api/drivers").session(student)).andExpect(status().isForbidden());
        mvc.perform(secure(post("/api/schedules"),student)).andExpect(status().isForbidden());
        mvc.perform(post("/api/queue/join").session(student)).andExpect(status().isForbidden());
    }

    @Test
    void queueUsesAccountAndHonorsOrder() throws Exception {
        var a=signIn("011231001");
        var b=signIn("011231002");
        var admin=signIn("admin");
        var id=routes.findByName(Network.CAMPUS).orElseThrow().getId();
        for (var session:new MockHttpSession[]{a,a,b}) {
            mvc.perform(secure(post("/api/queue/join"),session).contentType(APPLICATION_JSON)
                .content("{\"routeId\":"+id+",\"studentId\":\"other\"}")).andExpect(status().isOk());
        }
        mvc.perform(get("/api/queue/me").session(b)).andExpect(jsonPath("$.position").value(2));
        mvc.perform(secure(post("/api/queue/board/"+id),a)).andExpect(status().isForbidden());
        mvc.perform(secure(post("/api/queue/board/"+id),admin)).andExpect(status().isOk());
        mvc.perform(get("/api/queue/me").session(a)).andExpect(jsonPath("$.routeId").doesNotExist());
        mvc.perform(get("/api/queue/me").session(b)).andExpect(jsonPath("$.position").value(1));
        mvc.perform(secure(delete("/api/queue/me"),b)).andExpect(status().isOk());
        mvc.perform(secure(post("/api/queue/board/"+id),admin)).andExpect(status().isBadRequest());
    }

    @Test
    void positionsFollowTheRouteBothWays() {
        var trip=trips.findAll().get(0);
        var path=network.paths().get(trip.getRoute().getName());
        trip.setInbound(false);
        trip.dispatch(1000,0);
        assertThat(fleet.signal(trip,1000).lon()).isEqualTo(path.get(0).lon());
        assertThat(fleet.signal(trip,3000).lon()).isLessThan(path.get(0).lon());
        trip.setInbound(true);
        assertThat(fleet.signal(trip,1000).lon()).isEqualTo(path.get(path.size()-1).lon());
        var approaching = fleet.signal(trip,3000);
        var traveled = path.get(path.size()-1).distance(new Network.Point(approaching.lon(),approaching.lat()));
        assertThat(traveled).isBetween(15.0,16.1);
    }

    @Test
    void supervisorCreatesChangesAndDispatches() throws Exception {
        var admin=signIn("admin");
        String change="""
            {"busId":4,"driverId":4,"routeId":2,"arrivalTime":"15:00","departureTime":"15:30",
             "status":"SCHEDULED","inbound":false}
            """;
        var saved=mvc.perform(secure(post("/api/schedules"),admin).contentType(APPLICATION_JSON).content(change))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        long id=mapper.readTree(saved).get("id").asLong();
        String edit="/api/schedules/"+id;
        mvc.perform(secure(put(edit),admin).contentType(APPLICATION_JSON).content(change.replace("15:30","14:00")))
                .andExpect(status().isBadRequest());
        mvc.perform(secure(put(edit),admin).contentType(APPLICATION_JSON).content(change.replace("15:30","16:00")))
                .andExpect(jsonPath("$.departureTime").value("16:00:00"));
        mvc.perform(secure(patch(edit+"/status"),admin).contentType(APPLICATION_JSON).content("{\"status\":\"DEPARTED\"}"))
                .andExpect(status().isOk());
        assertThat(fleet.positions()).anyMatch(signal->signal.id()==id);
        mvc.perform(secure(post("/api/schedules"),admin).contentType(APPLICATION_JSON).content(change.replace("SCHEDULED","BOARDING")))
                .andExpect(status().isBadRequest());
    }

    @Autowired LineService lines;
    @Autowired LineReportRepository counts;
    @Autowired BusRepository buses;

    private LineService.Summary line(long route, boolean inbound) {
        return lines.board().lines().stream()
                .filter(r -> r.routeId() == route && r.inbound() == inbound).findFirst().orElseThrow();
    }

    @Test
    @Transactional
    void physicalLineIsPublicButOnlySupervisorsCanCount() throws Exception {
        var admin = signIn("admin");
        var student = signIn("011231001");
        var id = routes.findByName("Kuril").orElseThrow().getId();
        var url = "/api/lines/" + id + "?inbound=false";
        mvc.perform(get("/api/lines")).andExpect(status().isOk())
                .andExpect(jsonPath("$.lines.length()").value(14))
                .andExpect(jsonPath("$.lines[0].coaches").doesNotExist());
        mvc.perform(get(url)).andExpect(status().isUnauthorized());
        mvc.perform(get(url).session(student)).andExpect(status().isForbidden());
        mvc.perform(get(url).session(admin)).andExpect(status().isOk());
        var edit = lines.editor(id, false);
        var coach = edit.coaches().get(0);
        String body = mapper.writeValueAsString(Map.of("revision",edit.revision(),"waiting",200,
                "boarded",Map.of(coach.key(),2)));
        mvc.perform(secure(put(url),student).contentType(APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());
        mvc.perform(put(url).session(admin).contentType(APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());
        for (String bad : new String[]{"-2","1.3","100000","null"}) {
            String invalid = body.replace("\"waiting\":200", "\"waiting\":" + bad);
            mvc.perform(secure(put(url),admin).contentType(APPLICATION_JSON).content(invalid))
                    .andExpect(status().isBadRequest());
        }
        String overCapacity = mapper.writeValueAsString(Map.of("revision", edit.revision(), "waiting", 0,
                "boarded", Map.of(coach.key(), coach.capacity() + 1)));
        mvc.perform(secure(put(url),admin).contentType(APPLICATION_JSON).content(overCapacity))
                .andExpect(status().isBadRequest());
        mvc.perform(secure(put(url),admin).contentType(APPLICATION_JSON).content(body))
                .andExpect(status().isOk());
        counts.flush();
        assertThat(line(id,false).seatsLeft()).isEqualTo(50);
        assertThat(line(id,false).shortage()).isEqualTo(150);
        assertThat(line(id,true).waiting()).isNull();
        mvc.perform(secure(put(url),admin).contentType(APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest());
    }

    @Test
    @Transactional
    void threeFiftySeatBusesOnlyServeTheirOwnDirectionAndLine() {
        var route = routes.findByName("Notun Bazar").orElseThrow();
        long id = route.getId();
        var start = LocalTime.NOON;
        var out = new ArrayList<Schedule>();
        for (int i = 0; i < 4; i++) {
            var bus = buses.save(new LargeBus("TEST-" + i, 50, 80, 90));
            var trip = new Schedule(bus, route, start, start.plusMinutes(10), ScheduleStatus.BOARDING);
            trip.setInbound(i==3);
            out.add(trips.save(trip));
        }
        var editor = lines.editor(id,false);
        assertThat(editor.line().waiting()).isNull();
        assertThat(editor.line().busCount()).isEqualTo(3);
        assertThat(editor.line().capacity()).isEqualTo(150);
        assertThat(line(id,true).capacity()).isEqualTo(50);
        var onboard = new HashMap<String,Integer>();
        editor.coaches().forEach(c -> onboard.put(c.key(),0));
        for(int waiting : new int[]{300,200,150,100,0}){
            lines.record(id,false,lines.editor(id,false).revision(),waiting,onboard);
            counts.flush();
            var reading = line(id,false);
            assertThat(reading.shortage()).isEqualTo(Math.max(0,waiting-150));
            assertThat(reading.surplus()).isEqualTo(Math.max(0,150-waiting));
            if(waiting==150) assertThat(reading.state()).isEqualTo(LineService.State.FULL);
        }
        out.get(1).setStatus(ScheduleStatus.DEPARTED);
        assertThat(line(id,false).state()).isEqualTo(LineService.State.CHANGED);
        assertThat(line(id,false).capacity()).isEqualTo(100);
        assertThat(line(id,false).surplus()).isNull();
        assertThat(line(id,true).waiting()).isNull();
    }

    @Test
    @Transactional
    void noBusStaleAndClosedAreNotSeatPromises() {
        var route=routes.findByName("Aftabnagar").orElseThrow();
        var id=route.getId();
        assertThat(line(id,false).waiting()).isNull();
        lines.record(id,false,-1,32,Map.of());
        assertThat(line(id,false).state()).isEqualTo(LineService.State.NO_BUS);
        assertThat(line(id,false).waiting()).isEqualTo(32);
        var saved=counts.findById(LineService.id(id,false)).orElseThrow();
        saved.record(32,Map.of(),System.currentTimeMillis()-LineService.VALID_MILLIS);
        assertThat(line(id,false).state()).isEqualTo(LineService.State.STALE);
        assertThat(line(id,false).waiting()).isNull();
        route.setActive(false);
        assertThat(line(id,false).state()).isEqualTo(LineService.State.CLOSED);
    }
}
