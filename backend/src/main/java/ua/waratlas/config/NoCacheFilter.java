package ua.waratlas.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;

import java.io.IOException;

/**
 * /api/** без Cache-Control браузер кешує евристично (жоден заголовок цього
 * не забороняв) — після зміни даних у БД фронт міг показувати старий /api/world
 * навіть після звичайного reload, поки не зробиш hard-refresh. Забороняємо
 * кеш явно.
 */
@Component
public class NoCacheFilter extends HttpFilter {

    @Override
    protected void doFilter(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws IOException, ServletException {
        if (req.getRequestURI().startsWith("/api/")) {
            res.setHeader("Cache-Control", "no-store");
        }
        chain.doFilter(req, res);
    }
}
