"use strict";

const express = require("express");
const { createAuthController } = require("../controllers/auth");

function createAuthRouter({
    db,
    env,
    authMiddleware,
    authRateLimiter = (req, res, next) => next(),
}) {
    const router = express.Router();
    const controller = createAuthController({ db, env });

    router.post("/register", authRateLimiter, controller.register);
    router.post("/login", authRateLimiter, controller.login);
    router.get("/me", authMiddleware, controller.me);

    return router;
}

module.exports = { createAuthRouter };
