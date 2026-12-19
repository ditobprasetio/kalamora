"use strict";

const { AppError } = require("../errors");
const { verifyToken } = require("../helpers/jwt");

function createAuthMiddleware(db, env) {
    async function auth(req, res, next) {
        const header = req.headers.authorization;
        if (!header || typeof header !== "string") {
            throw new AppError(
                401,
                "UNAUTHORIZED",
                "Token tidak ada atau tidak valid",
            );
        }
        const match = header.match(/^Bearer\s+(.+)$/i);
        if (!match) {
            throw new AppError(
                401,
                "UNAUTHORIZED",
                "Token tidak ada atau tidak valid",
            );
        }
        let payload;
        try {
            payload = verifyToken(match[1], env);
        } catch {
            throw new AppError(
                401,
                "UNAUTHORIZED",
                "Token tidak valid atau sudah kedaluwarsa",
            );
        }
        const userId = Number(payload.sub);
        if (!Number.isInteger(userId) || userId <= 0) {
            throw new AppError(401, "UNAUTHORIZED", "Token tidak valid");
        }
        const user = await db.User.findOne({ where: { id: userId } });
        if (!user) {
            throw new AppError(401, "UNAUTHORIZED", "Akun tidak ditemukan");
        }
        req.user = user;
        req.tokenPayload = payload;
        next();
    }

    return auth;
}

module.exports = { createAuthMiddleware };
