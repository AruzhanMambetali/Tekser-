package kz.iitu.tekser.web;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.io.IOException;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final AuthInterceptor auth;

    public WebConfig(AuthInterceptor auth) { this.auth = auth; }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(auth).addPathPatterns("/api/**").excludePathPatterns("/api/auth/**", "/api/health");
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        // Any local dev port (Vite picks 5174, 5175… if 5173 is busy)
        registry.addMapping("/api/**").allowedOriginPatterns("http://localhost:*", "http://127.0.0.1:*").allowedMethods("*");
    }

    /** Single-container mode: React routes like /s/course/c1 return index.html of the built frontend. */
    @Bean
    OncePerRequestFilter spaFallback() {
        boolean hasFrontend = new ClassPathResource("static/index.html").exists();
        return new OncePerRequestFilter() {
            @Override
            protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain) throws ServletException, IOException {
                String p = req.getRequestURI();
                if (hasFrontend && "GET".equals(req.getMethod()) && !p.startsWith("/api") && !p.contains(".") && !p.equals("/index.html")) {
                    req.getRequestDispatcher("/index.html").forward(req, res);
                    return;
                }
                chain.doFilter(req, res);
            }
        };
    }
}
