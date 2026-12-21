"use strict";

const { AppError } = require("../errors");

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const MAX_TEMPLATE_BYTES = 10 * 1024 * 1024;

function magicType(buffer) {
    if (!Buffer.isBuffer(buffer)) return null;
    if (
        buffer.length >= 3 &&
        buffer[0] === 0xff &&
        buffer[1] === 0xd8 &&
        buffer[2] === 0xff
    ) {
        return "image/jpeg";
    }
    if (
        buffer.length >= 8 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
    ) {
        return "image/png";
    }
    if (
        buffer.length >= 12 &&
        buffer.toString("ascii", 0, 4) === "RIFF" &&
        buffer.toString("ascii", 8, 12) === "WEBP"
    ) {
        return "image/webp";
    }
    return null;
}

const EXTENSIONS = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
};

function validateImageFile(file, { kind }) {
    if (!file) {
        throw new AppError(
            400,
            "FILE_REQUIRED",
            "File gambar wajib diunggah pada field image",
        );
    }
    const maxBytes = kind === "photo" ? MAX_PHOTO_BYTES : MAX_TEMPLATE_BYTES;
    if (file.size > maxBytes) {
        throw new AppError(
            413,
            "FILE_TOO_LARGE",
            `Ukuran file maksimal ${maxBytes / (1024 * 1024)} MB`,
        );
    }
    if (file.size === 0) {
        throw new AppError(400, "INVALID_FILE", "File gambar kosong");
    }
    const allowed =
        kind === "photo"
            ? ["image/jpeg"]
            : ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.mimetype)) {
        throw new AppError(
            400,
            "INVALID_FILE_TYPE",
            "Tipe file gambar tidak didukung",
        );
    }
    const detected = magicType(file.buffer);
    if (
        !detected ||
        !allowed.includes(detected) ||
        detected !== file.mimetype
    ) {
        throw new AppError(
            400,
            "INVALID_FILE_TYPE",
            "Isi file tidak sesuai dengan tipe gambar yang diizinkan",
        );
    }
    return {
        mimeType: detected,
        extension: EXTENSIONS[detected],
    };
}

module.exports = {
    MAX_PHOTO_BYTES,
    MAX_TEMPLATE_BYTES,
    magicType,
    validateImageFile,
};
