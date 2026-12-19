"use strict";

const path = require("path");
require("dotenv").config({
    path: path.join(__dirname, "..", ".env"),
    quiet: true,
});

const { z } = require("zod");
const { PLACEHOLDER_VALUES } = require("../helpers/constants");

const PORT_DEFAULT = 3000;

function parsePort(value, ctx) {
    if (value === undefined || value === "") return PORT_DEFAULT;
    const number = Number(value);
    if (!Number.isInteger(number) || number < 1 || number > 65535) {
        ctx.addIssue({
            code: "custom",
            message: "PORT harus integer 1 sampai 65535",
        });
        return z.NEVER;
    }
    return number;
}

function buildSchema() {
    return z
        .object({
            NODE_ENV: z
                .enum(["development", "test", "production"])
                .default("development"),
            PORT: z.any().transform(parsePort),
            DATABASE_URL: z
                .string()
                .min(1, "DATABASE_URL wajib diisi")
                .refine(
                    (value) => /^postgres(ql)?:\/\//.test(value),
                    "DATABASE_URL harus URL Postgres",
                ),
            CORS_ORIGIN: z.string().trim().min(1, "CORS_ORIGIN wajib diisi"),
            JWT_SECRET: z
                .string()
                .min(32, "JWT_SECRET minimal 32 karakter")
                .refine(
                    (value) =>
                        value.trim() !== PLACEHOLDER_VALUES.JWT_SECRET,
                    "JWT_SECRET masih memakai placeholder dari .env.example",
                ),
            JWT_EXPIRES_IN: z.string().trim().min(1).default("7d"),
            IMAGEKIT_URL_ENDPOINT: z
                .string()
                .trim()
                .url("IMAGEKIT_URL_ENDPOINT harus URL valid")
                .refine(
                    (value) =>
                        value !== PLACEHOLDER_VALUES.IMAGEKIT_URL_ENDPOINT,
                    "IMAGEKIT_URL_ENDPOINT masih memakai placeholder dari .env.example",
                ),
            IMAGEKIT_PUBLIC_KEY: z
                .string()
                .trim()
                .min(1, "IMAGEKIT_PUBLIC_KEY wajib diisi")
                .refine(
                    (value) =>
                        value !== PLACEHOLDER_VALUES.IMAGEKIT_PUBLIC_KEY,
                    "IMAGEKIT_PUBLIC_KEY masih memakai placeholder dari .env.example",
                ),
            IMAGEKIT_PRIVATE_KEY: z
                .string()
                .trim()
                .min(1, "IMAGEKIT_PRIVATE_KEY wajib diisi")
                .refine(
                    (value) =>
                        value !== PLACEHOLDER_VALUES.IMAGEKIT_PRIVATE_KEY,
                    "IMAGEKIT_PRIVATE_KEY masih memakai placeholder dari .env.example",
                ),
            IMAGEKIT_TEMPLATE_FOLDER: z
                .string()
                .trim()
                .min(1)
                .default("/kalamora/templates"),
            IMAGEKIT_PHOTO_FOLDER: z
                .string()
                .trim()
                .min(1)
                .default("/kalamora/photos"),
        })
        .superRefine((value, ctx) => {
            const origins = value.CORS_ORIGIN.split(",")
                .map((item) => item.trim())
                .filter(Boolean);
            if (origins.length === 0) {
                ctx.addIssue({
                    code: "custom",
                    message: "CORS_ORIGIN minimal berisi satu origin",
                    path: ["CORS_ORIGIN"],
                });
            }
            if (value.NODE_ENV === "production" && origins.includes("*")) {
                ctx.addIssue({
                    code: "custom",
                    message:
                        "CORS_ORIGIN tidak boleh memakai wildcard * di production",
                    path: ["CORS_ORIGIN"],
                });
            }
            for (const origin of origins) {
                if (origin !== "*" && !/^https?:\/\/[^/\s]+$/i.test(origin)) {
                    ctx.addIssue({
                        code: "custom",
                        message: "CORS_ORIGIN berisi origin yang tidak valid",
                        path: ["CORS_ORIGIN"],
                    });
                }
            }
        });
}

function formatZodError(error) {
    return error.issues
        .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
        .join("; ");
}

function loadEnv(input = process.env) {
    const parsed = buildSchema().safeParse(input);
    if (!parsed.success) {
        const err = new Error(
            `Konfigurasi environment tidak valid: ${formatZodError(parsed.error)}`,
        );
        err.code = "INVALID_ENV";
        err.issues = parsed.error.issues;
        throw err;
    }
    const env = parsed.data;
    env.corsOrigins = env.CORS_ORIGIN.split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    env.port = env.PORT;
    return env;
}

module.exports = { loadEnv, formatZodError };
