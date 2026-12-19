"use strict";

const { AppError } = require("../errors");

function formatZodIssues(error) {
    return error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
    }));
}

function sanitizeLogText(value) {
    return String(value)
        .replace(/(Bearer\s+)[A-Za-z0-9\-._~+/]+=*/gi, "$1[REDACTED]")
        .replace(
            /\b(password(?:_hash)?|token|secret|private_key|public_key|api_key|authorization)\b\s*[:=]\s*["']?[^\s"',;}]+/gi,
            "$1=[REDACTED]",
        );
}

function createErrorHandler(logger = console) {
    return (err, req, res, next) => {
        if (res.headersSent) return next(err);

        if (err && err.name === "ZodError" && Array.isArray(err.issues)) {
            return res.status(400).json({
                error: {
                    code: "VALIDATION_ERROR",
                    message: "Input tidak valid",
                    details: formatZodIssues(err),
                },
            });
        }

        if (err instanceof AppError) {
            const body = {
                error: {
                    code: err.code,
                    message: err.message,
                },
            };
            if (err.details !== undefined) body.error.details = err.details;
            return res.status(err.status).json(body);
        }

        if (err && err.name === "MulterError") {
            if (err.code === "LIMIT_FILE_SIZE") {
                return res.status(413).json({
                    error: {
                        code: "FILE_TOO_LARGE",
                        message: "Ukuran file terlalu besar",
                    },
                });
            }
            return res.status(400).json({
                error: {
                    code: "INVALID_UPLOAD",
                    message: "Upload file tidak valid",
                },
            });
        }

        if (err && err.type === "entity.parse.failed") {
            return res.status(400).json({
                error: {
                    code: "INVALID_JSON",
                    message: "Body JSON tidak valid",
                },
            });
        }

        if (err && err.type === "entity.too.large") {
            return res.status(413).json({
                error: {
                    code: "PAYLOAD_TOO_LARGE",
                    message: "Body request terlalu besar",
                },
            });
        }

        if (err && err.name === "SequelizeUniqueConstraintError") {
            return res.status(409).json({
                error: {
                    code: "CONFLICT",
                    message: "Data dengan nilai unik yang sama sudah ada",
                },
            });
        }

        if (
            err &&
            (err.name === "SequelizeValidationError" ||
                err.name === "SequelizeForeignKeyConstraintError")
        ) {
            const details = Array.isArray(err.errors)
                ? err.errors.map((item) => ({
                      field: item.path || "",
                      message: item.message,
                  }))
                : undefined;
            return res.status(400).json({
                error: {
                    code: "VALIDATION_ERROR",
                    message: "Data tidak valid",
                    ...(details ? { details } : {}),
                },
            });
        }

        if (err && err.name === "SequelizeDatabaseError") {
            const pgCode = err.parent && err.parent.code;
            if (pgCode === "23505") {
                return res.status(409).json({
                    error: {
                        code: "CONFLICT",
                        message: "Data dengan nilai unik yang sama sudah ada",
                    },
                });
            }
            if (["23514", "23503", "23502", "22P02"].includes(pgCode)) {
                return res.status(400).json({
                    error: {
                        code: "VALIDATION_ERROR",
                        message: "Data tidak valid",
                    },
                });
            }
        }

        const errorMessage = err && err.message
            ? sanitizeLogText(err.message)
            : "Unknown error";
        const errorStack = err && err.stack
            ? sanitizeLogText(err.stack)
            : "";
        logger.error(
            `request error: ${errorMessage}${errorStack ? `\n${errorStack}` : ""}`,
        );
        return res.status(500).json({
            error: {
                code: "INTERNAL_ERROR",
                message: "Terjadi kesalahan pada server",
            },
        });
    };
}

module.exports = { createErrorHandler };
