"use strict";

const { Op } = require("sequelize");
const { AppError } = require("../errors");
const { parsePagination, idParamSchema } = require("../validators/common");
const { photoUploadFieldsSchema } = require("../validators/photo");
const { serializePhoto, paginationMeta } = require("../helpers/serializers");
const { validateImageFile } = require("../helpers/upload");
const { formatWibTimestamp, RETENTION_DAYS } = require("../helpers/constants");
const { uploadChecked } = require("../helpers/imagekitUpload");
const {
    cleanupUploadedFile,
    enqueueDeletionJob,
    joinFolder,
} = require("../helpers/deletionJobs");

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_FILENAME_RETRIES = 5;

async function buildPhotoFileName(
    db,
    userId,
    username,
    templateSlug,
    date,
    excluded = new Set(),
) {
    const base = `${username}_${templateSlug}_${formatWibTimestamp(date)}`;
    const rows = await db.Photo.findAll({
        where: {
            user_id: userId,
            template_slug: templateSlug,
            file_name: { [Op.like]: `${base}%` },
        },
        attributes: ["file_name"],
        raw: true,
    });
    const used = new Set();
    for (const row of rows) {
        const name = row.file_name;
        if (typeof name !== "string" || !name.startsWith(base)) continue;
        if (/^(_[0-9]+)?\.jpg$/.test(name.slice(base.length))) used.add(name);
    }
    for (const name of excluded) used.add(name);
    if (!used.has(`${base}.jpg`)) return `${base}.jpg`;
    let suffix = 2;
    while (used.has(`${base}_${suffix}.jpg`)) suffix += 1;
    return `${base}_${suffix}.jpg`;
}

async function queueAndCleanupUploadedFile(
    db,
    imagekit,
    fileId,
    { logger, worker },
) {
    try {
        await enqueueDeletionJob(db, fileId);
    } catch (err) {
        logger.error(
            `gagal enqueue job hapus file_id=${fileId}: ${err && err.name ? err.name : "Error"}`,
        );
    }
    await cleanupUploadedFile(db, imagekit, fileId, { logger, worker });
    if (worker && typeof worker.kickJobs === "function") {
        worker.kickJobs().catch((err) => {
            logger.error(
                `kick job hapus gagal: ${err && err.name ? err.name : "Error"}`,
            );
        });
    }
}

function createPhotoController({
    db,
    env,
    imagekit,
    worker,
    logger = console,
}) {
    return {
        async list(req, res) {
            const { page, limit } = parsePagination(req.query);
            const { rows, count } = await db.Photo.findAndCountAll({
                where: {
                    user_id: req.user.id,
                    expires_at: { [Op.gt]: db.sequelize.fn("NOW") },
                },
                order: [
                    ["created_at", "DESC"],
                    ["id", "DESC"],
                ],
                limit,
                offset: (page - 1) * limit,
            });
            res.json({
                data: rows.map((photo) => serializePhoto(photo)),
                meta: paginationMeta({ page, limit, total: count }),
            });
        },

        async create(req, res) {
            const fields = photoUploadFieldsSchema.parse(req.body || {});
            const fileInfo = validateImageFile(req.file, { kind: "photo" });

            if (fields.clientRequestId) {
                const existing = await db.Photo.findOne({
                    where: {
                        user_id: req.user.id,
                        client_request_id: fields.clientRequestId,
                    },
                });
                if (existing) {
                    return res
                        .status(200)
                        .json({ data: { photo: serializePhoto(existing) } });
                }
            }

            const template = await db.Template.findByPk(fields.templateId);
            if (!template) {
                throw new AppError(
                    404,
                    "TEMPLATE_NOT_FOUND",
                    "Template tidak ditemukan",
                );
            }
            if (!template.is_active) {
                throw new AppError(
                    422,
                    "TEMPLATE_INACTIVE",
                    "Template tidak aktif",
                );
            }

            const uploadDate = new Date();
            const folder = joinFolder(
                env.IMAGEKIT_PHOTO_FOLDER,
                req.user.storage_key,
            );
            const attemptedFileNames = new Set();
            let photo = null;

            for (let attempt = 0; attempt < MAX_FILENAME_RETRIES; attempt += 1) {
                const fileName = await buildPhotoFileName(
                    db,
                    req.user.id,
                    req.user.username,
                    template.slug,
                    uploadDate,
                    attemptedFileNames,
                );
                const uploaded = await uploadChecked({
                    imagekit,
                    db,
                    logger,
                    worker,
                    buffer: req.file.buffer,
                    fileName,
                    folder,
                    mimeType: fileInfo.mimeType,
                });

                if (
                    uploaded.width !== template.width ||
                    uploaded.height !== template.height
                ) {
                    await cleanupUploadedFile(db, imagekit, uploaded.fileId, {
                        logger,
                        worker,
                    });
                    throw new AppError(
                        422,
                        "DIMENSION_MISMATCH",
                        "Dimensi gambar tidak sesuai ukuran template",
                    );
                }

                const createdAt = new Date();
                try {
                    photo = await db.Photo.create({
                        user_id: req.user.id,
                        template_id: template.id,
                        template_name: template.name,
                        template_slug: template.slug,
                        client_request_id: fields.clientRequestId ?? null,
                        file_name: fileName,
                        image_file_id: uploaded.fileId,
                        image_url: uploaded.url,
                        width: uploaded.width,
                        height: uploaded.height,
                        file_size_bytes: req.file.size,
                        created_at: createdAt,
                        expires_at: new Date(
                            createdAt.getTime() + RETENTION_DAYS * DAY_MS,
                        ),
                    });
                    break;
                } catch (err) {
                    if (
                        err &&
                        err.name === "SequelizeUniqueConstraintError" &&
                        fields.clientRequestId
                    ) {
                        const existing = await db.Photo.findOne({
                            where: {
                                user_id: req.user.id,
                                client_request_id: fields.clientRequestId,
                            },
                        });
                        if (existing) {
                            await queueAndCleanupUploadedFile(
                                db,
                                imagekit,
                                uploaded.fileId,
                                { logger, worker },
                            );
                            return res.status(200).json({
                                data: { photo: serializePhoto(existing) },
                            });
                        }
                    }
                    if (
                        err &&
                        err.name === "SequelizeUniqueConstraintError" &&
                        attempt < MAX_FILENAME_RETRIES - 1
                    ) {
                        attemptedFileNames.add(fileName);
                        await cleanupUploadedFile(
                            db,
                            imagekit,
                            uploaded.fileId,
                            { logger, worker },
                        );
                        continue;
                    }
                    if (err && err.name === "SequelizeUniqueConstraintError") {
                        await cleanupUploadedFile(
                            db,
                            imagekit,
                            uploaded.fileId,
                            { logger, worker },
                        );
                        throw err;
                    }
                    await queueAndCleanupUploadedFile(
                        db,
                        imagekit,
                        uploaded.fileId,
                        { logger, worker },
                    );
                    throw err;
                }
            }

            res.status(201).json({ data: { photo: serializePhoto(photo) } });
        },

        async remove(req, res) {
            const params = idParamSchema.parse(req.params);
            await db.sequelize.transaction(async (transaction) => {
                const photo = await db.Photo.findOne({
                    where: {
                        id: params.id,
                        user_id: req.user.id,
                        expires_at: { [Op.gt]: db.sequelize.fn("NOW") },
                    },
                    lock: transaction.LOCK.UPDATE,
                    transaction,
                });
                if (!photo) {
                    throw new AppError(
                        404,
                        "PHOTO_NOT_FOUND",
                        "Foto tidak ditemukan",
                    );
                }
                const fileId = photo.image_file_id;
                await photo.destroy({ transaction });
                await enqueueDeletionJob(db, fileId, { transaction });
            });

            if (worker && typeof worker.kickJobs === "function") {
                worker.kickJobs().catch((err) => {
                    logger.error(
                        `kick job hapus gagal: ${err && err.name ? err.name : "Error"}`,
                    );
                });
            }
            res.status(204).send();
        },
    };
}

module.exports = { createPhotoController };
