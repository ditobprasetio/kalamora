"use strict";

const bcrypt = require("../helpers/bcrypt");
const {
    USERNAME_REGEX,
    BCRYPT_REGEX,
    isStrongPassword,
    passwordPolicyMessage,
    assertStrongPassword,
} = require("../helpers/constants");

module.exports = (sequelize, DataTypes) => {
    const User = sequelize.define(
        "User",
        {
            id: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true,
            },
            username: {
                type: DataTypes.STRING(30),
                allowNull: false,
                unique: true,
                validate: {
                    notNull: { msg: "username wajib diisi" },
                    notEmpty: { msg: "username wajib diisi" },
                    len: {
                        args: [3, 30],
                        msg: "username harus 3 sampai 30 karakter",
                    },
                    isLowercase: { msg: "username harus huruf kecil" },
                    is: { args: [USERNAME_REGEX], msg: "username tidak valid" },
                },
            },
            email: {
                type: DataTypes.STRING(254),
                allowNull: false,
                unique: true,
                validate: {
                    notNull: { msg: "email wajib diisi" },
                    notEmpty: { msg: "email wajib diisi" },
                    len: {
                        args: [5, 254],
                        msg: "email harus 5 sampai 254 karakter",
                    },
                    isEmail: { msg: "email tidak valid" },
                    isLowercase: { msg: "email harus huruf kecil" },
                },
            },
            password_hash: {
                type: DataTypes.STRING(255),
                allowNull: false,
                validate: {
                    notNull: { msg: "password_hash wajib diisi" },
                    notEmpty: { msg: "password_hash wajib diisi" },
                    len: {
                        args: [60, 60],
                        msg: "password_hash harus 60 karakter",
                    },
                    is: {
                        args: [BCRYPT_REGEX],
                        msg: "password_hash harus hash bcrypt valid",
                    },
                },
            },
            password: {
                type: DataTypes.VIRTUAL,
                allowNull: true,
                validate: {
                    isStrongPassword(value) {
                        if (value === undefined || value === null) return;
                        if (!isStrongPassword(value)) {
                            throw new Error(passwordPolicyMessage());
                        }
                    },
                },
            },
            role: {
                type: DataTypes.STRING(10),
                allowNull: false,
                defaultValue: "user",
                validate: {
                    notNull: { msg: "role wajib diisi" },
                    isIn: {
                        args: [["user", "admin"]],
                        msg: "role harus user atau admin",
                    },
                },
            },
            storage_key: {
                type: DataTypes.UUID,
                allowNull: false,
                unique: true,
                defaultValue: DataTypes.UUIDV4,
                validate: {
                    notNull: { msg: "storage_key wajib diisi" },
                    isUUID: { args: [4], msg: "storage_key harus UUID v4" },
                },
            },
            created_at: {
                type: DataTypes.DATE,
                allowNull: false,
                field: "created_at",
                validate: {
                    notNull: { msg: "created_at wajib diisi" },
                    isDate: { msg: "created_at harus tanggal valid" },
                },
            },
            updated_at: {
                type: DataTypes.DATE,
                allowNull: false,
                field: "updated_at",
                validate: {
                    notNull: { msg: "updated_at wajib diisi" },
                    isDate: { msg: "updated_at harus tanggal valid" },
                },
            },
        },
        {
            tableName: "users",
            timestamps: false,
            defaultScope: {
                attributes: { exclude: ["password_hash"] },
            },
            scopes: {
                withPassword: {
                    attributes: [
                        "id",
                        "username",
                        "email",
                        "password_hash",
                        "role",
                        "storage_key",
                        "created_at",
                        "updated_at",
                    ],
                },
            },
            indexes: [
                { unique: true, fields: ["username"] },
                { unique: true, fields: ["email"] },
                { unique: true, fields: ["storage_key"] },
            ],
            hooks: {
                beforeValidate: async (user) => {
                    if (user.password !== undefined && user.password !== null) {
                        assertStrongPassword(user.password);
                        user.password_hash = await bcrypt.hash(
                            user.password,
                            12,
                        );
                    }
                    if (!user.created_at) user.created_at = new Date();
                    user.updated_at = new Date();
                },
            },
        },
    );

    User.prototype.toJSON = function toJSON() {
        const values = { ...this.get() };
        delete values.password_hash;
        delete values.password;
        return values;
    };

    User.associate = (models) => {
        User.hasMany(models.Photo, { foreignKey: "user_id", as: "photos" });
    };

    return User;
};
