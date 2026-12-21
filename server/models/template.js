"use strict";

const {
    SLUG_REGEX,
    slotsValidationError,
    isHttpsUrl,
} = require("../helpers/constants");

module.exports = (sequelize, DataTypes) => {
    const Template = sequelize.define(
        "Template",
        {
            id: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true,
            },
            name: {
                type: DataTypes.STRING(60),
                allowNull: false,
                validate: {
                    notNull: { msg: "name wajib diisi" },
                    notEmpty: { msg: "name wajib diisi" },
                    len: {
                        args: [3, 60],
                        msg: "name harus 3 sampai 60 karakter",
                    },
                },
            },
            slug: {
                type: DataTypes.STRING(80),
                allowNull: false,
                unique: true,
                validate: {
                    notNull: { msg: "slug wajib diisi" },
                    notEmpty: { msg: "slug wajib diisi" },
                    len: {
                        args: [1, 80],
                        msg: "slug harus 1 sampai 80 karakter",
                    },
                    isLowercase: { msg: "slug harus huruf kecil" },
                    is: { args: [SLUG_REGEX], msg: "slug tidak valid" },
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
            slots: {
                type: DataTypes.JSONB,
                allowNull: false,
                validate: {
                    notNull: { msg: "slots wajib diisi" },
                    slotsValid() {
                        if (this.slots === undefined || this.slots === null)
                            return;
                        const err = slotsValidationError(this.slots);
                        if (err) throw new Error(err);
                    },
                },
            },
            is_active: {
                type: DataTypes.BOOLEAN,
                allowNull: false,
                defaultValue: true,
                validate: {
                    notNull: { msg: "is_active wajib diisi" },
                    isIn: {
                        args: [[true, false]],
                        msg: "is_active harus boolean",
                    },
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
            tableName: "templates",
            timestamps: false,
            indexes: [
                { unique: true, fields: ["slug"] },
                { unique: true, fields: ["image_file_id"] },
            ],
            hooks: {
                beforeValidate: (template) => {
                    if (!template.created_at) template.created_at = new Date();
                    template.updated_at = new Date();
                },
            },
        },
    );

    Template.associate = (models) => {
        Template.hasMany(models.Photo, {
            foreignKey: "template_id",
            as: "photos",
        });
    };

    return Template;
};
