"use strict";

const express = require("express");
const { AppError } = require("../errors");
const { createAuthMiddleware } = require("../middlewares/auth");
const { requireAdmin } = require("../middlewares/role");
const { createLazySweepMiddleware } = require("../middlewares/lazySweep");
const { createRateLimiter } = require("../middlewares/rateLimit");
const { getHealth } = require("../controllers/health");
const { createAuthRouter } = require("./auth");
const { createTemplatesRouter } = require("./templates");
const { createPhotosRouter } = require("./photos");
const { createAdminRouter } = require("./admin");

function createRouter({ db, env, imagekit, worker, logger = console }) {
    const router = express.Router();

    router.use(createLazySweepMiddleware(worker));

    router.get("/health", getHealth);

    const authRateLimiter = createRateLimiter({
        windowMs: 15 * 60 * 1000,
        max: 30,
    });
    const uploadRateLimiter = createRateLimiter({
        windowMs: 15 * 60 * 1000,
        max: 60,
    });

    const authMiddleware = createAuthMiddleware(db, env);
    router.use(
        "/api/auth",
        createAuthRouter({ db, env, authMiddleware, authRateLimiter }),
    );
    router.use("/api/templates", authMiddleware, createTemplatesRouter({ db }));
    router.use(
        "/api/photos",
        authMiddleware,
        createPhotosRouter({
            db,
            env,
            imagekit,
            worker,
            logger,
            uploadRateLimiter,
        }),
    );
    router.use(
        "/api/admin",
        authMiddleware,
        requireAdmin,
        createAdminRouter({
            db,
            env,
            imagekit,
            worker,
            logger,
            uploadRateLimiter,
        }),
    );

    router.use((req, res, next) => {
        next(new AppError(404, "NOT_FOUND", "Endpoint tidak ditemukan"));
    });

    return router;
}

module.exports = { createRouter };
