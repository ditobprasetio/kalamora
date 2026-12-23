"use strict";

const {
    SLUG_REGEX,
    FILE_NAME_REGEX,
    isHttpsUrl,
    RETENTION_DAYS,
} = require("../helpers/constants");

const DAY_MS = 24 * 60 * 60 * 1000;

module.exports = (sequelize, DataTypes) => {
    const Photo = sequelize.define(
        "Photo",
        {
            id: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true,
            },
            user_id: {
                type: DataTypes.INTEGER,
                allowNull: false,
                validate: {
                    notNull: { msg: "user_id wajib diisi" },
                    isInt: { msg: "user_id harus integer" },
                    min: { args: [1], msg: "user_id minimal 1" },
                },
            },
            template_id: {
                type: DataTypes.INTEGER,
                allowNull: true,
                validate: {
                    isInt: { msg: "template_id harus integer" },
                    min: { args: [1], msg: "template_id minimal 1" },
                },
            },
            client_request_id: {
                type: DataTypes.STRING(64),
                allowNull: true,
                validate: {
                    len: {
                        args: [8, 64],
                        msg: "client_request_id harus 8 sampai 64 karakter",
                    },
                    is: {
                        args: [/^[A-Za-z0-9_-]{8,64}$/],
                        msg: "client_request_id tidak valid",
                    },
                },
            },
            template_name: {
                type: DataTypes.STRING(60),
                allowNull: false,
                validate: {
                    notNull: { msg: "template_name wajib diisi" },
                    notEmpty: { msg: "template_name wajib diisi" },
                    len: {
                        args: [3, 60],
                        msg: "template_name harus 3 sampai 60 karakter",
                    },
                },
            },
            template_slug: {
                type: DataTypes.STRING(80),
                allowNull: false,
                validate: {
                    notNull: { msg: "template_slug wajib diisi" },
                    notEmpty: { msg: "template_slug wajib diisi" },
                    len: {
                        args: [1, 80],
                        msg: "template_slug harus 1 sampai 80 karakter",
                    },
                    is: {
                        args: [SLUG_REGEX],
                        msg: "template_slug tidak valid",
                    },
                },
            },
            file_name: {
                type: DataTypes.STRING(255),
                allowNull: false,
                unique: true,
                validate: {
                    notNull: { msg: "file_name wajib diisi" },
                    notEmpty: { msg: "file_name wajib diisi" },
                    len: {
                        args: [1, 255],
                        msg: "file_name maksimal 255 karakter",
                    },
                    is: {
                        args: [FILE_NAME_REGEX],
                        msg: "file_name harus berakhiran .jpg dan valid",
                    },
                },
            },
            image_file_id: {
                type: DataTypes.STRING(255),
                allowNull: false,
                unique: true,
                validate: {
                    notNull: { msg: "image_file_id wajib diisi" },
                    notEmpty: { msg: "image_file_id wajib diisi" },
                    len: {
                        args: [1, 255],
                        msg: "image_file_id maksimal 255 karakter",
                    },
                },
            },
            image_url: {
                type: DataTypes.TEXT,
                allowNull: false,
                validate: {
                    notNull: { msg: "image_url wajib diisi" },
                    notEmpty: { msg: "image_url wajib diisi" },
                    isUrl: { msg: "image_url harus URL https valid" },
                    isHttpsUrl() {
                        if (!isHttpsUrl(this.image_url))
                            throw new Error("image_url harus URL https valid");
                    },
                },
            },
            width: {
                type: DataTypes.INTEGER,
                allowNull: false,
                validate: {
                    notNull: { msg: "width wajib diisi" },
                    isInt: { msg: "width harus integer" },
                    min: { args: [1], msg: "width minimal 1" },
                },
            },
            height: {
                type: DataTypes.INTEGER,
                allowNull: false,
                validate: {
                    notNull: { msg: "height wajib diisi" },
                    isInt: { msg: "height harus integer" },
                    min: { args: [1], msg: "height minimal 1" },
                },
            },
            file_size_bytes: {
                type: DataTypes.INTEGER,
                allowNull: true,
                validate: {
                    isInt: { msg: "file_size_bytes harus integer" },
                    min: { args: [1], msg: "file_size_bytes minimal 1" },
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
            expires_at: {
                type: DataTypes.DATE,
                allowNull: false,
                field: "expires_at",
                validate: {
                    notNull: { msg: "expires_at wajib diisi" },
                    isDate: { msg: "expires_at harus tanggal valid" },
                    isRetentionWindow(value) {
                        if (!this.created_at || !value) return;
                        const created = new Date(this.created_at).getTime();
                        const expires = new Date(value).getTime();
                        if (Number.isNaN(created) || Number.isNaN(expires))
                            return;
                        if (expires - created !== RETENTION_DAYS * DAY_MS) {
                            throw new Error(
                                "expires_at harus tepat 30 hari setelah created_at",
                            );
                        }
                    },
                },
            },
        },
        {
            tableName: "photos",
            timestamps: false,
            indexes: [
                { unique: true, fields: ["file_name"] },
                { unique: true, fields: ["image_file_id"] },
                {
                    name: "photos_user_client_request_idx",
                    unique: true,
                    fields: ["user_id", "client_request_id"],
                },
                { fields: ["user_id", "created_at"] },
                { fields: ["template_id"] },
                { fields: ["expires_at"] },
            ],
            hooks: {
                beforeValidate: (photo) => {
                    if (!photo.created_at) {
                        photo.created_at = new Date();
                        if (!photo.expires_at) {
                            photo.expires_at = new Date(
                                photo.created_at.getTime() +
                                    RETENTION_DAYS * DAY_MS,
                            );
                        }
                    }
                },
            },
        },
    );

    Photo.associate = (models) => {
        Photo.belongsTo(models.User, { foreignKey: "user_id", as: "owner" });
        Photo.belongsTo(models.Template, {
            foreignKey: "template_id",
            as: "template",
        });
    };

    return Photo;
};
