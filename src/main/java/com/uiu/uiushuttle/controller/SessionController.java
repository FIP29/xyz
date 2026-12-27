package com.uiu.uiushuttle.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
public class SessionController {
    @GetMapping("/api/session")
    public Map<String,Object> session(Authentication auth, CsrfToken csrf, @Value("${shuttle.demo}") boolean demo) {
        return Map.of("csrf", csrf.getToken(), "demo", demo,
            "username", auth == null ? "" : auth.getName(),
            "role", auth == null ? "GUEST" : auth.getAuthorities().iterator().next().getAuthority().substring(5));
    }
}
