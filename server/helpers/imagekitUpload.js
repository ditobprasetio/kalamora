"use strict";

const { AppError } = require("../errors");
const { isHttpsUrl } = require("./constants");
const { cleanupUploadedFile } = require("./deletionJobs");

async function uploadChecked({
    imagekit,
    db,
    logger,
    worker,
    buffer,
    fileName,
    folder,
    mimeType,
}) {
    let result;
    try {
        result = await imagekit.upload({ buffer, fileName, folder, mimeType });
    } catch (err) {
        const status = err && err.status ? ` status=${err.status}` : "";
        logger.error(
            `imagekit upload gagal: ${err && err.name ? err.name : "Error"}${status}`,
        );
        throw new AppError(
            502,
            "IMAGEKIT_UPLOAD_FAILED",
            "Gagal mengunggah file ke ImageKit",
        );
    }

    const valid =
        result &&
        typeof result.fileId === "string" &&
        result.fileId.length > 0 &&
        result.fileId.length <= 255 &&
        typeof result.url === "string" &&
        isHttpsUrl(result.url) &&
        Number.isInteger(result.width) &&
        result.width > 0 &&
        Number.isInteger(result.height) &&
        result.height > 0;

    if (!valid) {
        if (
            result &&
            typeof result.fileId === "string" &&
            result.fileId.length > 0
        ) {
            await cleanupUploadedFile(db, imagekit, result.fileId, {
                logger,
                worker,
            });
        }
        throw new AppError(
            502,
            "IMAGEKIT_UPLOAD_FAILED",
            "Respons ImageKit tidak valid",
        );
    }

    return result;
}

module.exports = { uploadChecked };
