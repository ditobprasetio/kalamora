"use strict";

const { Op, QueryTypes } = require("sequelize");
const {
    SWEEP_INTERVAL_MS,
    LAZY_SWEEP_INTERVAL_MS,
    SWEEP_BATCH_SIZE,
    JOB_BACKOFF_BASE_MS,
    JOB_BACKOFF_MAX_MS,
} = require("./helpers/constants");

const JOB_LEASE_MS = 5 * 60 * 1000;

class RetentionWorker {
    constructor({
        db,
        imagekit,
        logger = console,
        sweepIntervalMs = SWEEP_INTERVAL_MS,
        lazyIntervalMs = LAZY_SWEEP_INTERVAL_MS,
        batchSize = SWEEP_BATCH_SIZE,
        backoffBaseMs = JOB_BACKOFF_BASE_MS,
        backoffMaxMs = JOB_BACKOFF_MAX_MS,
        jobLeaseMs = JOB_LEASE_MS,
    }) {
        this.db = db;
        this.imagekit = imagekit;
        this.logger = logger;
        this.sweepIntervalMs = sweepIntervalMs;
        this.lazyIntervalMs = lazyIntervalMs;
        this.batchSize = batchSize;
        this.backoffBaseMs = backoffBaseMs;
        this.backoffMaxMs = backoffMaxMs;
        this.jobLeaseMs = jobLeaseMs;
        this._sweepPromise = null;
        this._jobsPromise = null;
        this._cyclePromise = null;
        this._lastLazyAt = 0;
        this._interval = null;
    }

    async _doSweep() {
        let totalDeleted = 0;
        for (;;) {
            const deletedCount = await this.db.sequelize.transaction(
                async (transaction) => {
                    const rows = await this.db.sequelize.query(
                        `DELETE FROM photos
           WHERE id IN (
             SELECT id FROM photos
             WHERE expires_at <= NOW()
             ORDER BY id ASC
             LIMIT $1
             FOR UPDATE SKIP LOCKED
           )
           RETURNING image_file_id`,
                        {
                            bind: [this.batchSize],
                            type: QueryTypes.SELECT,
                            transaction,
                        },
                    );
                    if (!rows.length) return 0;
                    const now = new Date();
                    await this.db.ImageDeletionJob.bulkCreate(
                        rows.map((row) => ({
                            file_id: row.image_file_id,
                            attempts: 0,
                            next_attempt_at: now,
                            created_at: now,
                        })),
                        { ignoreDuplicates: true, validate: true, transaction },
                    );
                    return rows.length;
                },
            );
            totalDeleted += deletedCount;
            if (deletedCount < this.batchSize) break;
        }
        return totalDeleted;
    }

    runSweep() {
        if (this._sweepPromise) return this._sweepPromise;
        this._sweepPromise = this._doSweep().finally(() => {
            this._sweepPromise = null;
        });
        return this._sweepPromise;
    }

    async _claimNextJob() {
        return this.db.sequelize.transaction(async (transaction) => {
            const job = await this.db.ImageDeletionJob.findOne({
                where: {
                    next_attempt_at: { [Op.lte]: this.db.sequelize.fn("NOW") },
                },
                order: [
                    ["next_attempt_at", "ASC"],
                    ["id", "ASC"],
                ],
                lock: transaction.LOCK.UPDATE,
                skipLocked: true,
                transaction,
            });
            if (!job) return null;
            const claimed = {
                id: job.id,
                file_id: job.file_id,
                attempts: job.attempts,
            };
            job.next_attempt_at = new Date(Date.now() + this.jobLeaseMs);
            await job.save({ transaction });
            return claimed;
        });
    }

    async _finalizeJob(claimed, deleteError) {
        await this.db.sequelize.transaction(async (transaction) => {
            const job = await this.db.ImageDeletionJob.findByPk(claimed.id, {
                transaction,
                lock: transaction.LOCK.UPDATE,
            });
            if (!job) return;
            if (!deleteError) {
                await job.destroy({ transaction });
                return;
            }
            const attempts = job.attempts + 1;
            job.attempts = attempts;
            const rawMessage = deleteError.message
                ? deleteError.message
                : String(deleteError || "unknown error");
            job.last_error = String(rawMessage).slice(0, 500);
            const backoff = Math.min(
                this.backoffBaseMs * 2 ** (attempts - 1),
                this.backoffMaxMs,
            );
            job.next_attempt_at = new Date(Date.now() + backoff);
            await job.save({ transaction });
            this.logger.error(
                `image deletion gagal file_id=${job.file_id} attempts=${attempts}`,
            );
        });
    }

    async _doProcessJobs() {
        let processed = 0;
        for (;;) {
            const claimed = await this._claimNextJob();
            if (!claimed) break;
            let deleteError = null;
            try {
                await this.imagekit.delete(claimed.file_id);
            } catch (err) {
                if (!(err && err.status === 404)) deleteError = err;
            }
            await this._finalizeJob(claimed, deleteError);
            processed += 1;
        }
        return processed;
    }

    processJobs() {
        if (this._jobsPromise) return this._jobsPromise;
        this._jobsPromise = this._doProcessJobs().finally(() => {
            this._jobsPromise = null;
        });
        return this._jobsPromise;
    }

    triggerCycle() {
        if (this._cyclePromise) return this._cyclePromise;
        this._cyclePromise = (async () => {
            await this.runSweep();
            await this.processJobs();
        })().finally(() => {
            this._cyclePromise = null;
        });
        return this._cyclePromise;
    }

    kickJobs() {
        return this.processJobs();
    }

    maybeTriggerLazy() {
        const now = Date.now();
        if (this._lastLazyAt && now - this._lastLazyAt < this.lazyIntervalMs)
            return;
        this._lastLazyAt = now;
        this.triggerCycle().catch((err) => {
            this.logger.error(
                `lazy retention sweep gagal: ${err && err.name ? err.name : "Error"}`,
            );
        });
    }

    start() {
        if (this._interval) return;
        this._interval = setInterval(() => {
            this.triggerCycle().catch((err) => {
                this.logger.error(
                    `retention sweep gagal: ${err && err.name ? err.name : "Error"}`,
                );
            });
        }, this.sweepIntervalMs);
        if (typeof this._interval.unref === "function") this._interval.unref();
    }

    stop() {
        if (this._interval) {
            clearInterval(this._interval);
            this._interval = null;
        }
    }
}

module.exports = { RetentionWorker };
