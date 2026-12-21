"use strict";

module.exports = (sequelize, DataTypes) => {
    const ImageDeletionJob = sequelize.define(
        "ImageDeletionJob",
        {
            id: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true,
            },
            file_id: {
                type: DataTypes.STRING(255),
                allowNull: false,
                unique: true,
                validate: {
                    notNull: { msg: "file_id wajib diisi" },
                    notEmpty: { msg: "file_id wajib diisi" },
                    len: {
                        args: [1, 255],
                        msg: "file_id maksimal 255 karakter",
                    },
                },
            },
            attempts: {
                type: DataTypes.INTEGER,
                allowNull: false,
                defaultValue: 0,
                validate: {
                    notNull: { msg: "attempts wajib diisi" },
                    isInt: { msg: "attempts harus integer" },
                    min: { args: [0], msg: "attempts tidak boleh negatif" },
                },
            },
            next_attempt_at: {
                type: DataTypes.DATE,
                allowNull: false,
                field: "next_attempt_at",
                validate: {
                    notNull: { msg: "next_attempt_at wajib diisi" },
                    isDate: { msg: "next_attempt_at harus tanggal valid" },
                },
            },
            last_error: {
                type: DataTypes.STRING(500),
                allowNull: true,
                field: "last_error",
                validate: {
                    len: {
                        args: [0, 500],
                        msg: "last_error maksimal 500 karakter",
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
        },
        {
            tableName: "image_deletion_jobs",
            timestamps: false,
            indexes: [
                { unique: true, fields: ["file_id"] },
                { fields: ["next_attempt_at"] },
            ],
            hooks: {
                beforeValidate: (job) => {
                    if (!job.created_at) job.created_at = new Date();
                    if (!job.next_attempt_at) job.next_attempt_at = new Date();
                },
            },
        },
    );

    return ImageDeletionJob;
};
