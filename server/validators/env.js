"use strict";

const path = require("path");
require("dotenv").config({
    path: path.join(__dirname, "..", ".env"),
    quiet: true,
});

const { isIP } = require("net");
const { z } = require("zod");
const { PLACEHOLDER_VALUES } = require("../helpers/constants");

const PORT_DEFAULT = 3000;

function normalizeHostname(hostname) {
    return hostname.toLowerCase().replace(/\.+$/, "");
}

function parseIpv6ToBytes(address) {
    let input = address.toLowerCase();
    const ipv4Match = input.match(/(\d+\.\d+\.\d+\.\d+)$/);
    if (ipv4Match) {
        const v4 = ipv4Match[1].split(".").map(Number);
        if (
            v4.length !== 4 ||
            v4.some((n) => !Number.isInteger(n) || n < 0 || n > 255)
        ) {
            return null;
        }
        const hi = ((v4[0] << 8) | v4[1]).toString(16);
        const lo = ((v4[2] << 8) | v4[3]).toString(16);
        input = `${input.slice(0, -ipv4Match[1].length)}${hi}:${lo}`;
    }
    const doubleIndex = input.indexOf("::");
    if (doubleIndex !== -1 && input.indexOf("::", doubleIndex + 2) !== -1) {
        return null;
    }
    let groups;
    if (doubleIndex !== -1) {
        const head = input.slice(0, doubleIndex);
        const tail = input.slice(doubleIndex + 2);
        const headGroups = head ? head.split(":") : [];
        const tailGroups = tail ? tail.split(":") : [];
        const missing = 8 - headGroups.length - tailGroups.length;
        if (missing < 1) return null;
        groups = [
            ...headGroups,
            ...Array(missing).fill("0"),
            ...tailGroups,
        ];
    } else {
        groups = input.split(":");
        if (groups.length !== 8) return null;
    }
    const bytes = [];
    for (const group of groups) {
        if (!/^[0-9a-f]{1,4}$/.test(group)) return null;
        const value = parseInt(group, 16);
        bytes.push((value >> 8) & 0xff, value & 0xff);
    }
    return bytes.length === 16 ? bytes : null;
}

function isLoopbackIpv6(address) {
    const bytes = parseIpv6ToBytes(address);
    if (!bytes) return false;
    if (bytes.every((b) => b === 0)) return true;
    if (bytes.slice(0, 15).every((b) => b === 0) && bytes[15] === 1) {
        return true;
    }
    const mapped =
        bytes.slice(0, 10).every((b) => b === 0) &&
        bytes[10] === 0xff &&
        bytes[11] === 0xff;
    if (!mapped) return false;
    const ipv4 = bytes.slice(12);
    return ipv4[0] === 127 || ipv4.every((b) => b === 0);
}

function isLoopbackIpv4(address) {
    const parts = address.split(".").map(Number);
    if (
        parts.length !== 4 ||
        parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)
    ) {
        return false;
    }
    return parts[0] === 127 || parts.every((n) => n === 0);
}

function isDisallowedProductionHost(rawHostname) {
    const hostname = normalizeHostname(rawHostname);
    if (!hostname) return true;
    if (hostname === "localhost" || hostname.endsWith(".localhost")) {
        return true;
    }
    const address = hostname.replace(/^\[|\]$/g, "");
    if (address === "0.0.0.0") return true;
    const ipVersion = isIP(address);
    if (ipVersion === 4) return isLoopbackIpv4(address);
    if (ipVersion === 6) return isLoopbackIpv6(address);
    return false;
}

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
                const validShape = /^https?:\/\/[^/\s]+$/i.test(origin);
                if (origin !== "*" && !validShape) {
                    ctx.addIssue({
                        code: "custom",
                        message: "CORS_ORIGIN berisi origin yang tidak valid",
                        path: ["CORS_ORIGIN"],
                    });
                    continue;
                }
                if (
                    value.NODE_ENV === "production" &&
                    origin !== "*" &&
                    validShape
                ) {
                    let hostname = "";
                    try {
                        hostname = new URL(origin).hostname;
                    } catch {
                        hostname = "";
                    }
                    if (
                        !/^https:\/\//i.test(origin) ||
                        isDisallowedProductionHost(hostname)
                    ) {
                        ctx.addIssue({
                            code: "custom",
                            message:
                                "CORS_ORIGIN di production wajib memakai https:// dengan hostname publik, bukan localhost/loopback/0.0.0.0",
                            path: ["CORS_ORIGIN"],
                        });
                    }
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
