"use strict";

const { AppError } = require("../errors");

function requireAdmin(req, res, next) {
    if (!req.user || req.user.role !== "admin") {
        throw new AppError(403, "FORBIDDEN", "Akses khusus admin");
    }
    next();
}

module.exports = { requireAdmin };
