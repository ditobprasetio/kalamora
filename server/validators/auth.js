"use strict";

const { z } = require("zod");
const {
    USERNAME_REGEX,
    isStrongPassword,
    passwordPolicyMessage,
} = require("../helpers/constants");
const { issue } = require("./common");

const usernameSchema = z
    .string()
    .transform((value) => value.trim().toLowerCase())
    .pipe(
        z
            .string()
            .min(3, "username harus 3 sampai 30 karakter")
            .max(30, "username harus 3 sampai 30 karakter")
            .regex(
                USERNAME_REGEX,
                "username hanya boleh huruf kecil, angka, titik, underscore, dan strip, minimal 3 karakter",
            ),
    );

const emailSchema = z
    .string()
    .transform((value) => value.trim().toLowerCase())
    .pipe(
        z
            .string()
            .min(5, "email harus 5 sampai 254 karakter")
            .max(254, "email harus 5 sampai 254 karakter")
            .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "email tidak valid"),
    );

const passwordSchema = z.string().superRefine((value, ctx) => {
    if (!isStrongPassword(value)) issue(ctx, passwordPolicyMessage());
});

const registerSchema = z
    .object({
        username: usernameSchema,
        email: emailSchema,
        password: passwordSchema,
    })
    .strict();

const loginSchema = z
    .object({
        username: usernameSchema,
        password: z
            .string()
            .min(1, "password wajib diisi")
            .refine(
                (value) => Buffer.byteLength(value, "utf8") <= 72,
                "password maksimal 72 byte",
            ),
    })
    .strict();

module.exports = {
    registerSchema,
    loginSchema,
};
