"use strict";

const { AppError } = require("../errors");

// Rate limiter in-memory per proses. Cukup untuk single-instance (Render free);
// kalau server di-scale ke beberapa instance, butuh store bersama (mis. Redis).
function createRateLimiter({
    windowMs = 15 * 60 * 1000,
    max = 30,
    keyGenerator,
    skip,
} = {}) {
    const hits = new Map();
    let nextCleanupAt = Date.now() + windowMs;

    function cleanupExpired(now) {
        if (now < nextCleanupAt) return;
        for (const [key, entry] of hits.entries()) {
            if (entry.resetAt <= now) hits.delete(key);
        }
        nextCleanupAt = now + windowMs;
    }

    function middleware(req, res, next) {
        if (typeof skip === "function" && skip(req)) return next();
        const now = Date.now();
        cleanupExpired(now);
        const key = (
            (typeof keyGenerator === "function" && keyGenerator(req))
            || req.ip
            || (req.socket && req.socket.remoteAddress)
            || "unknown"
        );
        let entry = hits.get(key);
        if (!entry || entry.resetAt <= now) {
            entry = { count: 0, resetAt: now + windowMs };
            hits.set(key, entry);
        }
        entry.count += 1;
        if (entry.count > max) {
            res.setHeader(
                "Retry-After",
                String(Math.max(1, Math.ceil((entry.resetAt - now) / 1000))),
            );
            return next(
                new AppError(
                    429,
                    "RATE_LIMITED",
                    "Terlalu banyak permintaan, coba lagi nanti",
                ),
            );
        }
        next();
    }

    middleware.reset = () => hits.clear();
    return middleware;
}

module.exports = { createRateLimiter };
