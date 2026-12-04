package kz.iitu.tekser.web;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import kz.iitu.tekser.model.User;
import kz.iitu.tekser.store.DataStore;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * Demo authentication: the user id comes in the X-User-Id header.
 * Target system: university SSO + JWT (Spring Security), the rest of the code stays the same.
 */
@Component
public class AuthInterceptor implements HandlerInterceptor {

    public static final String USER = "user";
    private final DataStore db;

    public AuthInterceptor(DataStore db) { this.db = db; }

    @Override
    public boolean preHandle(HttpServletRequest req, HttpServletResponse res, Object handler) throws Exception {
        if ("OPTIONS".equals(req.getMethod())) return true;
        String id = req.getHeader("X-User-Id");
        User u = id == null ? null : db.user(id).orElse(null);
        if (u == null) {
            res.setStatus(401);
            res.setContentType("application/json");
            res.getWriter().write("{\"error\":\"Not authenticated\"}");
            return false;
        }
        req.setAttribute(USER, u);
        return true;
    }

    public static void requireTeacher(User u) {
        if (u.isStudent()) throw ApiException.forbidden("Teachers only");
    }
}
