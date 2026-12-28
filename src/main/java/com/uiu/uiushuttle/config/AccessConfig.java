package com.uiu.uiushuttle.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class AccessConfig {
    @Bean
    BCryptPasswordEncoder encoder() { return new BCryptPasswordEncoder(); }

    @Bean
    InMemoryUserDetailsManager accounts(@Value("${shuttle.roster}") String roster,
                                        @Value("${shuttle.admin}") String password,
                                        BCryptPasswordEncoder encoder) {
        var users = new InMemoryUserDetailsManager();
        if (password.isBlank()) throw new IllegalArgumentException("Set the supervisor password");
        users.createUser(User.withUsername("admin").password(encoder.encode(password)).roles("SUPERVISOR").build());
        for (String account : roster.split(",")) {
            String[] values = account.trim().split(":", 2);
            if (!values[0].matches("[0-9]{9}") || values.length != 2 || values[1].isBlank())
                throw new IllegalArgumentException("Expected a nine-digit student ID and password");
            users.createUser(User.withUsername(values[0]).password(encoder.encode(values[1])).roles("STUDENT").build());
        }
        return users;
    }

    @Bean
    SecurityFilterChain access(HttpSecurity http) throws Exception {
        return http.authorizeHttpRequests(auth -> auth
            .requestMatchers("/api/session", "/api/health", "/api/feed", "/api/network").permitAll()
            .requestMatchers(HttpMethod.GET, "/api/lines").permitAll()
            .requestMatchers("/api/queue/join", "/api/queue/me").hasRole("STUDENT")
            .requestMatchers(HttpMethod.GET, "/api/routes", "/api/schedules", "/api/positions").authenticated()
            .requestMatchers("/api/**").hasRole("SUPERVISOR")
            .anyRequest().permitAll())
            .requestCache(cache -> cache.disable())
            .exceptionHandling(e -> e.authenticationEntryPoint((req,res,ex) -> res.setStatus(401)))
            .formLogin(form -> form.loginProcessingUrl("/api/login")
                .successHandler((req,res,auth) -> res.setStatus(204))
                .failureHandler((req,res,ex) -> res.setStatus(401)).permitAll())
            .logout(logout -> logout.logoutUrl("/api/logout")
                .logoutSuccessHandler((req,res,auth) -> res.setStatus(204)))
            .build();
    }
}
