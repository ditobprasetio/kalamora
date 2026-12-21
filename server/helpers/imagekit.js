"use strict";

function createImageKitAdapter(env) {
    const imagekitModule = require("@imagekit/nodejs");
    const ImageKit = imagekitModule.default || imagekitModule.ImageKit;
    const { toFile } = imagekitModule;
    const client = new ImageKit({
        privateKey: env.IMAGEKIT_PRIVATE_KEY,
        publicKey: env.IMAGEKIT_PUBLIC_KEY,
    });

    return {
        async upload({ buffer, fileName, folder, mimeType }) {
            const file = await toFile(buffer, fileName, { type: mimeType });
            const response = await client.files.upload({
                file,
                fileName,
                folder,
            });
            return {
                fileId: response.fileId,
                url: response.url,
                width: response.width,
                height: response.height,
            };
        },
        async delete(fileId) {
            try {
                await client.files.delete(fileId);
            } catch (err) {
                if (err && err.status === 404) return;
                throw err;
            }
        },
    };
}

module.exports = { createImageKitAdapter };
