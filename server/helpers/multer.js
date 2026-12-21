"use strict";

const multer = require("multer");
const { MAX_PHOTO_BYTES, MAX_TEMPLATE_BYTES } = require("./upload");

function createImageUpload(maxBytes) {
    return multer({
        storage: multer.memoryStorage(),
        limits: {
            fileSize: maxBytes,
            files: 1,
            fields: 5,
            parts: 10,
            fieldSize: 4 * 1024,
        },
    }).single("image");
}

function createPhotoUpload() {
    return createImageUpload(MAX_PHOTO_BYTES);
}

function createTemplateUpload() {
    return createImageUpload(MAX_TEMPLATE_BYTES);
}

module.exports = {
    createPhotoUpload,
    createTemplateUpload,
};
