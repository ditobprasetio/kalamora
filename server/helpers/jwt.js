"use strict";

const jwt = require("jsonwebtoken");

function signToken(user, env) {
    return jwt.sign({ sub: String(user.id), role: user.role }, env.JWT_SECRET, {
        algorithm: "HS256",
        expiresIn: env.JWT_EXPIRES_IN || "7d",
    });
}

function signPayload(payload, secret, options = {}) {
    return jwt.sign(payload, secret, { algorithm: "HS256", ...options });
}

function verifyToken(token, env) {
    const secret = typeof env === "string" ? env : env.JWT_SECRET;
    return jwt.verify(token, secret, { algorithms: ["HS256"] });
}

function decodeToken(token, options) {
    return jwt.decode(token, options);
}

module.exports = {
    signToken,
    signPayload,
    verifyToken,
    decodeToken,
};
