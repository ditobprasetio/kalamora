"use strict";

const path = require("path");
require("dotenv").config({
    path: path.join(__dirname, "..", ".env"),
    quiet: true,
});

const crypto = require("node:crypto");
const bcrypt = require("../helpers/bcrypt");
const {
    assertStrongPassword,
    USERNAME_REGEX,
    PLACEHOLDER_VALUES,
} = require("../helpers/constants");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function requireEnv(name) {
    const value = process.env[name];
    if (!value || !String(value).trim()) {
        throw new Error(
            `Env ${name} wajib diisi untuk menjalankan seeder admin`,
        );
    }
    return String(value).trim();
}

module.exports = {
    async up(queryInterface, Sequelize) {
        const username = requireEnv("ADMIN_USERNAME").toLowerCase();
        const email = requireEnv("ADMIN_EMAIL").toLowerCase();
        const password = requireEnv("ADMIN_PASSWORD");

        if (
            username.length < 3 ||
            username.length > 30 ||
            !USERNAME_REGEX.test(username)
        ) {
            throw new Error("ADMIN_USERNAME tidak valid");
        }
        if (
            email.length < 5 ||
            email.length > 254 ||
            !EMAIL_REGEX.test(email)
        ) {
            throw new Error("ADMIN_EMAIL tidak valid");
        }
        if (password === PLACEHOLDER_VALUES.ADMIN_PASSWORD) {
            throw new Error(
                "ADMIN_PASSWORD masih memakai nilai placeholder dari .env.example",
            );
        }
        try {
            assertStrongPassword(password);
        } catch (err) {
            throw new Error(
                "ADMIN_PASSWORD tidak memenuhi kebijakan password kuat",
            );
        }

        const db = require("../models");
        const existing = await db.User.scope("withPassword").findOne({
            where: { email },
        });

        if (existing) {
            existing.username = username;
            existing.password_hash = await bcrypt.hash(password, 12);
            existing.role = "admin";
            await existing.save();
        } else {
            await db.User.create({
                username,
                email,
                password,
                role: "admin",
                storage_key: crypto.randomUUID(),
            });
        }
    },

    async down() {
        // Sengaja tidak menghapus admin; penghapusan akun tidak dilakukan otomatis.
    },
};
