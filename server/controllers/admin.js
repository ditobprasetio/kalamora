"use strict";

const { randomUUID } = require("node:crypto");
const { Op } = require("sequelize");
const { AppError } = require("../errors");
const { parsePagination, idParamSchema } = require("../validators/common");
const {
    createTemplateFieldsSchema,
    patchTemplateSchema,
    generateSlugOrThrow,
} = require("../validators/template");
const { adminPhotosQuerySchema } = require("../validators/photo");
const {
    serializeTemplate,
    serializePhoto,
    serializeUser,
    paginationMeta,
} = require("../helpers/serializers");
const { validateImageFile } = require("../helpers/upload");
const { uploadChecked } = require("../helpers/imagekitUpload");
const {
    cleanupUploadedFile,
    enqueueDeletionJob,
    joinFolder,
} = require("../helpers/deletionJobs");

async function templateNameExists(db, name, excludeId) {
    const lowerName = db.sequelize.where(
        db.sequelize.fn("lower", db.sequelize.col("name")),
        name.trim().toLowerCase(),
    );
    const where = excludeId
        ? { [Op.and]: [lowerName, { id: { [Op.ne]: excludeId } }] }
        : lowerName;
    const found = await db.Template.findOne({ where, attributes: ["id"] });
    return Boolean(found);
}

async function findAvailableSlug(db, name, excludeId) {
    let base;
    try {
        base = generateSlugOrThrow(name);
    } catch (err) {
        throw new AppError(400, "VALIDATION_ERROR", err.message);
    }
    let candidate = base;
    let suffix = 2;
    for (;;) {
        const where = { slug: candidate };
        if (excludeId) where.id = { [Op.ne]: excludeId };
        const found = await db.Template.findOne({ where, attributes: ["id"] });
        if (!found) return candidate;
        const tail = `-${suffix}`;
        candidate = `${base.slice(0, 80 - tail.length).replace(/-+$/g, "")}${tail}`;
        suffix += 1;
    }
}

function templateUniqueConflict(err) {
    if (!err || err.name !== "SequelizeUniqueConstraintError") return null;
    const constraint = String(
        (err.parent && err.parent.constraint)
            || (err.original && err.original.constraint)
            || "",
    );
    const fields = err.fields || {};
    const message = String(err.message || "");
    if (
        constraint.includes("name_lower")
        || Object.prototype.hasOwnProperty.call(fields, "name")
        || /templates_name_lower|lower\(name\)/i.test(message)
    ) {
        return "name";
    }
    if (
        constraint.includes("slug")
        || Object.prototype.hasOwnProperty.call(fields, "slug")
        || /templates_slug/i.test(message)
    ) {
        return "slug";
    }
    if (/name/i.test(message) && !/slug/i.test(message)) return "name";
    if (/slug/i.test(message) && !/name/i.test(message)) return "slug";
    return "other";
}

const MAX_TEMPLATE_DIMENSION = 4096;

async function rejectOversizedTemplate(
    db,
    imagekit,
    uploaded,
    { logger, worker },
) {
    if (
        uploaded.width <= MAX_TEMPLATE_DIMENSION &&
        uploaded.height <= MAX_TEMPLATE_DIMENSION
    ) {
        return;
    }
    await cleanupUploadedFile(db, imagekit, uploaded.fileId, {
        logger,
        worker,
    });
    throw new AppError(
        422,
        "TEMPLATE_DIMENSIONS_TOO_LARGE",
        `Dimensi gambar melebihi batas maksimal ${MAX_TEMPLATE_DIMENSION} px per sisi`,
    );
}

function createAdminController({
    db,
    env,
    imagekit,
    worker,
    logger = console,
}) {
    return {
        async listTemplates(req, res) {
            const { page, limit } = parsePagination(req.query);
            const { rows, count } = await db.Template.findAndCountAll({
                order: [
                    ["created_at", "DESC"],
                    ["id", "DESC"],
                ],
                limit,
                offset: (page - 1) * limit,
            });
            res.json({
                data: rows.map(serializeTemplate),
                meta: paginationMeta({ page, limit, total: count }),
            });
        },

        async createTemplate(req, res) {
            const fields = createTemplateFieldsSchema.parse(req.body || {});
            const fileInfo = validateImageFile(req.file, { kind: "template" });

            if (await templateNameExists(db, fields.name)) {
                throw new AppError(
                    409,
                    "TEMPLATE_NAME_CONFLICT",
                    "Nama template sudah dipakai",
                );
            }
            const slug = await findAvailableSlug(db, fields.name);
            const fileName = `tpl-${randomUUID()}.${fileInfo.extension}`;
            const uploaded = await uploadChecked({
                imagekit,
                db,
                logger,
                worker,
                buffer: req.file.buffer,
                fileName,
                folder: joinFolder(env.IMAGEKIT_TEMPLATE_FOLDER),
                mimeType: fileInfo.mimeType,
            });
            await rejectOversizedTemplate(db, imagekit, uploaded, {
                logger,
                worker,
            });

            let template = null;
            try {
                let candidateSlug = slug;
                for (let attempt = 0; attempt < 3; attempt += 1) {
                    try {
                        template = await db.Template.create({
                            name: fields.name,
                            slug: candidateSlug,
                            image_url: uploaded.url,
                            image_file_id: uploaded.fileId,
                            width: uploaded.width,
                            height: uploaded.height,
                            slots: fields.slots,
                            is_active: true,
                        });
                        break;
                    } catch (err) {
                        const conflict = templateUniqueConflict(err);
                        if (conflict === "slug" && attempt < 2) {
                            candidateSlug = await findAvailableSlug(
                                db,
                                fields.name,
                            );
                            continue;
                        }
                        if (conflict === "name") {
                            throw new AppError(
                                409,
                                "TEMPLATE_NAME_CONFLICT",
                                "Nama template sudah dipakai",
                            );
                        }
                        if (conflict === "slug") {
                            throw new AppError(
                                409,
                                "TEMPLATE_NAME_CONFLICT",
                                "Slug template sudah dipakai",
                            );
                        }
                        throw err;
                    }
                }
            } catch (err) {
                await cleanupUploadedFile(db, imagekit, uploaded.fileId, {
                    logger,
                    worker,
                });
                throw err;
            }

            res.status(201).json({
                data: { template: serializeTemplate(template) },
            });
        },

        async updateTemplate(req, res) {
            const params = idParamSchema.parse(req.params);
            const body = patchTemplateSchema.parse(req.body || {});
            const template = await db.Template.findByPk(params.id);
            if (!template) {
                throw new AppError(
                    404,
                    "TEMPLATE_NOT_FOUND",
                    "Template tidak ditemukan",
                );
            }

            if (body.name !== undefined && body.name !== template.name) {
                if (await templateNameExists(db, body.name, params.id)) {
                    throw new AppError(
                        409,
                        "TEMPLATE_NAME_CONFLICT",
                        "Nama template sudah dipakai",
                    );
                }
                template.slug = await findAvailableSlug(
                    db,
                    body.name,
                    params.id,
                );
                template.name = body.name;
            }
            if (body.slots !== undefined) template.slots = body.slots;
            if (body.isActive !== undefined) template.is_active = body.isActive;

            for (let attempt = 0; attempt < 3; attempt += 1) {
                try {
                    await template.save();
                    break;
                } catch (err) {
                    const conflict = templateUniqueConflict(err);
                    if (
                        conflict === "slug"
                        && body.name !== undefined
                        && attempt < 2
                    ) {
                        template.slug = await findAvailableSlug(
                            db,
                            body.name,
                            params.id,
                        );
                        continue;
                    }
                    if (conflict === "name") {
                        throw new AppError(
                            409,
                            "TEMPLATE_NAME_CONFLICT",
                            "Nama template sudah dipakai",
                        );
                    }
                    if (conflict === "slug") {
                        throw new AppError(
                            409,
                            "TEMPLATE_NAME_CONFLICT",
                            "Slug template sudah dipakai",
                        );
                    }
                    throw err;
                }
            }
            res.json({ data: { template: serializeTemplate(template) } });
        },

        async replaceTemplateImage(req, res) {
            const params = idParamSchema.parse(req.params);
            const fileInfo = validateImageFile(req.file, { kind: "template" });
            const template = await db.Template.findByPk(params.id);
            if (!template) {
                throw new AppError(
                    404,
                    "TEMPLATE_NOT_FOUND",
                    "Template tidak ditemukan",
                );
            }

            const fileName = `tpl-${randomUUID()}.${fileInfo.extension}`;
            const uploaded = await uploadChecked({
                imagekit,
                db,
                logger,
                worker,
                buffer: req.file.buffer,
                fileName,
                folder: joinFolder(env.IMAGEKIT_TEMPLATE_FOLDER),
                mimeType: fileInfo.mimeType,
            });
            await rejectOversizedTemplate(db, imagekit, uploaded, {
                logger,
                worker,
            });
            let updatedTemplate = null;
            try {
                await db.sequelize.transaction(async (transaction) => {
                    const locked = await db.Template.findByPk(params.id, {
                        transaction,
                        lock: transaction.LOCK.UPDATE,
                    });
                    if (!locked) {
                        throw new AppError(
                            404,
                            "TEMPLATE_NOT_FOUND",
                            "Template tidak ditemukan",
                        );
                    }
                    const oldFileId = locked.image_file_id;
                    locked.image_url = uploaded.url;
                    locked.image_file_id = uploaded.fileId;
                    locked.width = uploaded.width;
                    locked.height = uploaded.height;
                    await locked.save({ transaction });
                    await enqueueDeletionJob(db, oldFileId, { transaction });
                    updatedTemplate = locked;
                });
            } catch (err) {
                await cleanupUploadedFile(db, imagekit, uploaded.fileId, {
                    logger,
                    worker,
                });
                throw err;
            }

            if (worker && typeof worker.kickJobs === "function") {
                worker.kickJobs().catch((err) => {
                    logger.error(
                        `kick job hapus gagal: ${err && err.name ? err.name : "Error"}`,
                    );
                });
            }
            res.json({
                data: { template: serializeTemplate(updatedTemplate) },
            });
        },

        async deleteTemplate(req, res) {
            const params = idParamSchema.parse(req.params);
            await db.sequelize.transaction(async (transaction) => {
                const template = await db.Template.findByPk(params.id, {
                    transaction,
                    lock: transaction.LOCK.UPDATE,
                });
                if (!template) {
                    throw new AppError(
                        404,
                        "TEMPLATE_NOT_FOUND",
                        "Template tidak ditemukan",
                    );
                }
                await enqueueDeletionJob(db, template.image_file_id, {
                    transaction,
                });
                await template.destroy({ transaction });
            });

            if (worker && typeof worker.kickJobs === "function") {
                worker.kickJobs().catch((err) => {
                    logger.error(
                        `kick job hapus gagal: ${err && err.name ? err.name : "Error"}`,
                    );
                });
            }
            res.status(204).end();
        },

        async listUsers(req, res) {
            const { page, limit } = parsePagination(req.query);
            const { rows, count } = await db.User.findAndCountAll({
                order: [
                    ["created_at", "DESC"],
                    ["id", "DESC"],
                ],
                limit,
                offset: (page - 1) * limit,
            });
            res.json({
                data: rows.map(serializeUser),
                meta: paginationMeta({ page, limit, total: count }),
            });
        },

        async listPhotos(req, res) {
            const { page, limit, userId } = adminPhotosQuerySchema.parse(
                req.query || {},
            );
            const where = {
                expires_at: { [Op.gt]: db.sequelize.fn("NOW") },
            };
            if (userId !== undefined) where.user_id = userId;
            const { rows, count } = await db.Photo.findAndCountAll({
                where,
                include: [
                    {
                        model: db.User,
                        as: "owner",
                        attributes: ["id", "username", "email"],
                    },
                ],
                order: [
                    ["created_at", "DESC"],
                    ["id", "DESC"],
                ],
                limit,
                offset: (page - 1) * limit,
                distinct: true,
            });
            res.json({
                data: rows.map((photo) => serializePhoto(photo, photo.owner)),
                meta: paginationMeta({ page, limit, total: count }),
            });
        },
    };
}

module.exports = { createAdminController };
