"use strict";

const { randomUUID } = require("node:crypto");
const { AppError } = require("../errors");
const bcrypt = require("../helpers/bcrypt");
const { signToken } = require("../helpers/jwt");
const { registerSchema, loginSchema } = require("../validators/auth");
const { serializeUser } = require("../helpers/serializers");

function createAuthController({ db, env }) {
    return {
        async register(req, res) {
            const body = registerSchema.parse(req.body || {});
            const user = await db.User.create({
                username: body.username,
                email: body.email,
                password: body.password,
                role: "user",
                storage_key: randomUUID(),
            });
            const token = signToken(user, env);
            res.status(201).json({
                data: { user: serializeUser(user), token },
            });
        },

        async login(req, res) {
            const body = loginSchema.parse(req.body || {});
            const user = await db.User.scope("withPassword").findOne({
                where: { username: body.username },
            });
            const storedHash = user
                ? user.password_hash
                : bcrypt.DUMMY_PASSWORD_HASH;
            const passwordMatches = await bcrypt.compare(
                body.password,
                storedHash,
            );
            if (!user || !passwordMatches) {
                throw new AppError(
                    401,
                    "INVALID_CREDENTIALS",
                    "Username atau password salah",
                );
            }
            const token = signToken(user, env);
            res.json({ data: { user: serializeUser(user), token } });
        },

        async me(req, res) {
            res.json({ data: { user: serializeUser(req.user) } });
        },
    };
}

module.exports = { createAuthController };
