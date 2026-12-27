package com.uiu.uiushuttle;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.uiu.uiushuttle.repository.*;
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
}
