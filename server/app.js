"use strict";

const express = require("express");
const cors = require("cors");
const { createRouter } = require("./routes");
const { createErrorHandler } = require("./middlewares/error");

function createApp({ db, env, imagekit, worker, logger = console }) {
    if (!db || !env || !imagekit) {
        throw new Error("createApp membutuhkan db, env, dan imagekit");
    }
    const app = express();
    app.disable("x-powered-by");
    app.set("trust proxy", env.NODE_ENV === "production" ? 1 : false);

    const isProduction = env.NODE_ENV === "production";
    app.use((req, res, next) => {
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("X-Frame-Options", "DENY");
        res.setHeader("Referrer-Policy", "no-referrer");
        res.setHeader(
            "Permissions-Policy",
            "camera=(self), microphone=(), geolocation=()",
        );
        res.setHeader(
            "Content-Security-Policy",
            "default-src 'none'; frame-ancestors 'none'",
        );
        if (isProduction) {
            res.setHeader(
                "Strict-Transport-Security",
                "max-age=31536000; includeSubDomains",
            );
        }
        if (req.path === "/api" || req.path.startsWith("/api/")) {
            res.setHeader("Cache-Control", "no-store");
        }
        next();
    });

    app.use(
        cors({
            origin(origin, callback) {
                if (!origin) return callback(null, true);
                if (
                    env.corsOrigins.includes("*") ||
                    env.corsOrigins.includes(origin)
                ) {
                    return callback(null, true);
                }
                return callback(null, false);
            },
            methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
            allowedHeaders: ["Content-Type", "Authorization"],
            credentials: false,
        }),
    );

    app.use(express.json({ limit: "1mb" }));

    app.use(createRouter({ db, env, imagekit, worker, logger }));
    app.use(createErrorHandler(logger));

    return app;
}

module.exports = { createApp };
