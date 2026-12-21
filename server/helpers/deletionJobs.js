"use strict";

async function enqueueDeletionJob(db, fileId, { transaction } = {}) {
    const now = new Date();
    await db.ImageDeletionJob.bulkCreate(
        [
            {
                file_id: fileId,
                attempts: 0,
                next_attempt_at: now,
                created_at: now,
            },
        ],
        {
            ignoreDuplicates: true,
            validate: true,
            transaction,
        },
    );
}

async function cleanupUploadedFile(
    db,
    imagekit,
    fileId,
    { logger = console, worker } = {},
) {
    if (!fileId) return false;
    try {
        await imagekit.delete(fileId);
        return false;
    } catch (err) {
        logger.error(
            `imagekit cleanup delete gagal file_id=${fileId}: ${err && err.name ? err.name : "Error"}`,
        );
        try {
            await enqueueDeletionJob(db, fileId);
            if (worker && typeof worker.kickJobs === "function") {
                worker.kickJobs().catch(() => {});
            }
            return true;
        } catch (queueErr) {
            logger.error(
                `gagal enqueue job hapus file_id=${fileId}: ${queueErr && queueErr.name ? queueErr.name : "Error"}`,
            );
            return false;
        }
    }
}

function joinFolder(...parts) {
    const cleaned = parts
        .filter((part) => part !== undefined && part !== null)
        .map((part) => String(part).trim())
        .filter(Boolean)
        .map((part) => part.replace(/^\/+|\/+$/g, ""))
        .filter(Boolean);
    return "/" + cleaned.join("/");
}

module.exports = {
    enqueueDeletionJob,
    cleanupUploadedFile,
    joinFolder,
};
