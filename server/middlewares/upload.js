"use strict";

const {
    createPhotoUpload,
    createTemplateUpload,
} = require("../helpers/multer");

const photoUpload = createPhotoUpload();
const templateUpload = createTemplateUpload();

module.exports = {
    photoUpload,
    templateUpload,
};
