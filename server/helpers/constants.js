"use strict";

const RETENTION_DAYS = 30;
const SWEEP_INTERVAL_MS = 10 * 60 * 1000;
const LAZY_SWEEP_INTERVAL_MS = 10 * 60 * 1000;
const SWEEP_BATCH_SIZE = 100;
const JOB_BACKOFF_BASE_MS = 60 * 1000;
const JOB_BACKOFF_MAX_MS = 6 * 60 * 60 * 1000;

const USERNAME_REGEX = /^[a-z0-9][a-z0-9._-]{1,28}[a-z0-9]$/;
const SLUG_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const FILE_NAME_REGEX = /^[a-z0-9._-]+\.jpg$/;
const BCRYPT_REGEX = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

const SLOT_KEYS = ["x", "y", "w", "h"];

const PLACEHOLDER_VALUES = {
    JWT_SECRET: "minimal-32-karakter-rahasia-anda-di-sini",
    IMAGEKIT_URL_ENDPOINT: "https://ik.imagekit.io/your_endpoint",
    IMAGEKIT_PUBLIC_KEY: "public_key_anda",
    IMAGEKIT_PRIVATE_KEY: "private_key_anda",
    ADMIN_PASSWORD: "GantiPasswordKuat123!",
};

function isStrongPassword(value) {
    if (typeof value !== "string") return false;
    if (value.length < 8) return false;
    if (Buffer.byteLength(value, "utf8") > 72) return false;
    if (!/[A-Za-z]/.test(value)) return false;
    if (!/[0-9]/.test(value)) return false;
    if (!/[^A-Za-z0-9\s]/.test(value)) return false;
    return true;
}

function passwordPolicyMessage() {
    return "Password minimal 8 karakter dan maksimal 72 byte, harus memiliki huruf, angka, dan karakter spesial";
}

function assertStrongPassword(value) {
    if (!isStrongPassword(value)) {
        const err = new Error(passwordPolicyMessage());
        err.code = "WEAK_PASSWORD";
        throw err;
    }
}

function slotsValidationError(slots) {
    if (!Array.isArray(slots)) return "slots harus berupa array";
    if (slots.length < 1 || slots.length > 6)
        return "slots harus berisi 1 sampai 6 item";
    for (let i = 0; i < slots.length; i += 1) {
        const slot = slots[i];
        if (!slot || typeof slot !== "object" || Array.isArray(slot)) {
            return `slots[${i}] harus berupa objek`;
        }
        const keys = Object.keys(slot);
        if (
            keys.length !== SLOT_KEYS.length ||
            keys.some((k) => !SLOT_KEYS.includes(k))
        ) {
            return `slots[${i}] harus memiliki key persis x, y, w, h`;
        }
        for (const key of SLOT_KEYS) {
            const value = slot[key];
            if (typeof value !== "number" || !Number.isFinite(value)) {
                return `slots[${i}].${key} harus angka finite`;
            }
            if (value < 0 || value > 100) {
                return `slots[${i}].${key} harus di antara 0 dan 100`;
            }
        }
        if (!(slot.w > 0)) return `slots[${i}].w harus lebih dari 0`;
        if (!(slot.h > 0)) return `slots[${i}].h harus lebih dari 0`;
        if (slot.x + slot.w > 100) return `slots[${i}] keluar batas kanan`;
        if (slot.y + slot.h > 100) return `slots[${i}] keluar batas bawah`;
    }
    for (let i = 0; i < slots.length; i += 1) {
        for (let j = i + 1; j < slots.length; j += 1) {
            const a = slots[i];
            const b = slots[j];
            const overlapX = a.x < b.x + b.w && a.x + a.w > b.x;
            const overlapY = a.y < b.y + b.h && a.y + a.h > b.y;
            if (overlapX && overlapY) {
                return `slots[${i}] dan slots[${j}] overlap`;
            }
        }
    }
    return null;
}

function isHttpsUrl(value) {
    if (typeof value !== "string") return false;
    try {
        const parsed = new URL(value);
        return parsed.protocol === "https:" && Boolean(parsed.hostname);
    } catch {
        return false;
    }
}

function slugify(name) {
    return String(name)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 80)
        .replace(/-+$/g, "");
}

function formatWibTimestamp(date = new Date()) {
    const wib = new Date(date.getTime() + 7 * 60 * 60 * 1000);
    const pad = (n) => String(n).padStart(2, "0");
    return (
        [
            wib.getUTCFullYear(),
            pad(wib.getUTCMonth() + 1),
            pad(wib.getUTCDate()),
        ].join("-") +
        "-" +
        [
            pad(wib.getUTCHours()),
            pad(wib.getUTCMinutes()),
            pad(wib.getUTCSeconds()),
        ].join("-")
    );
}

module.exports = {
    RETENTION_DAYS,
    SWEEP_INTERVAL_MS,
    LAZY_SWEEP_INTERVAL_MS,
    SWEEP_BATCH_SIZE,
    JOB_BACKOFF_BASE_MS,
    JOB_BACKOFF_MAX_MS,
    USERNAME_REGEX,
    SLUG_REGEX,
    FILE_NAME_REGEX,
    BCRYPT_REGEX,
    PLACEHOLDER_VALUES,
    isStrongPassword,
    passwordPolicyMessage,
    assertStrongPassword,
    slotsValidationError,
    isHttpsUrl,
    slugify,
    formatWibTimestamp,
};
