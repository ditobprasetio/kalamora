"use strict";

const {
    db,
    fakeImageKit,
    DAY_MS,
    ensureSchema,
    resetDb,
    closeTestDatabase,
    createWorker,
    enqueueDeletionJob,
    createUser,
    createTemplateDirect,
    createPhotoDirect,
} = require("./helpers");

beforeAll(async () => {
    await ensureSchema();
});

afterAll(async () => {
    await closeTestDatabase();
});

beforeEach(async () => {
    await resetDb();
    fakeImageKit.reset();
});

test("sapuan retensi, retry job, 404 dianggap sukses, dan concurrency aman", async () => {
    const user = await createUser();
    const template = await createTemplateDirect();
    const expired = await createPhotoDirect(user, template, {
        created_at: new Date(Date.now() - 31 * DAY_MS),
        expires_at: new Date(Date.now() - DAY_MS),
    });
    const active = await createPhotoDirect(user, template);

    const worker = createWorker({ backoffBaseMs: 60_000 });
    await Promise.all([worker.runSweep(), worker.runSweep()]);
    expect(await db.Photo.findByPk(expired.id)).toBeNull();
    expect(await db.Photo.findByPk(active.id)).toBeTruthy();
    const jobs = await db.ImageDeletionJob.findAll();
    expect(jobs).toHaveLength(1);
    expect(jobs[0].file_id).toBe(expired.image_file_id);

    fakeImageKit.state.deleteErrors.push(new Error("imagekit down"));
    await worker.processJobs();
    let job = await db.ImageDeletionJob.findOne({
        where: { file_id: expired.image_file_id },
    });
    expect(job).toBeTruthy();
    expect(job.attempts).toBe(1);
    expect(job.last_error).toMatch(/imagekit down/);
    expect(new Date(job.next_attempt_at).getTime()).toBeGreaterThan(Date.now());
    expect(fakeImageKit.state.deleteCalls).toHaveLength(1);

    job.next_attempt_at = new Date(Date.now() - 1000);
    await job.save();
    await worker.processJobs();
    job = await db.ImageDeletionJob.findOne({
        where: { file_id: expired.image_file_id },
    });
    expect(job).toBeNull();
    expect(fakeImageKit.state.deleteCalls).toHaveLength(2);
    expect(fakeImageKit.state.deleted).toContain(expired.image_file_id);

    await worker.processJobs();
    expect(fakeImageKit.state.deleteCalls).toHaveLength(2);

    await enqueueDeletionJob(db, "missing_file_404");
    fakeImageKit.state.deleteErrors.push(
        Object.assign(new Error("not found"), { status: 404 }),
    );
    await worker.processJobs();
    expect(
        await db.ImageDeletionJob.findOne({
            where: { file_id: "missing_file_404" },
        }),
    ).toBeNull();
    expect(fakeImageKit.state.deleteCalls).toHaveLength(3);

    const concurrentExpired = await createPhotoDirect(user, template, {
        created_at: new Date(Date.now() - 32 * DAY_MS),
        expires_at: new Date(Date.now() - 2 * DAY_MS),
    });
    const workerA = createWorker();
    const workerB = createWorker();
    await Promise.all([workerA.runSweep(), workerB.runSweep()]);
    const concurrentJobs = await db.ImageDeletionJob.findAll({
        where: { file_id: concurrentExpired.image_file_id },
    });
    expect(concurrentJobs).toHaveLength(1);
    expect(await db.Photo.findByPk(concurrentExpired.id)).toBeNull();
});

test("sapuan tidak menyentuh background template dan proses job paralel tidak menghapus dobel", async () => {
    const user = await createUser();
    const template = await createTemplateDirect();
    const expired = await createPhotoDirect(user, template, {
        created_at: new Date(Date.now() - 31 * DAY_MS),
        expires_at: new Date(Date.now() - DAY_MS),
    });
    const workerA = createWorker();
    const workerB = createWorker();

    await Promise.all([workerA.runSweep(), workerB.runSweep()]);
    const jobs = await db.ImageDeletionJob.findAll();
    expect(jobs.map((job) => job.file_id)).toEqual([expired.image_file_id]);
    expect(jobs.some((job) => job.file_id === template.image_file_id)).toBe(
        false,
    );

    await Promise.all([workerA.processJobs(), workerB.processJobs()]);
    expect(fakeImageKit.state.deleteCalls).toEqual([expired.image_file_id]);
    expect(fakeImageKit.state.deleted).toEqual([expired.image_file_id]);
    expect(await db.ImageDeletionJob.count()).toBe(0);
});

test("retry job memotong last_error 500 karakter dan membatasi backoff maksimal", async () => {
    const maxBackoffMs = 6 * 60 * 60 * 1000;
    const worker = createWorker({
        backoffBaseMs: 60 * 60 * 1000,
        backoffMaxMs: maxBackoffMs,
    });
    await enqueueDeletionJob(db, "long_error_file");
    const job = await db.ImageDeletionJob.findOne({
        where: { file_id: "long_error_file" },
    });
    job.attempts = 9;
    job.next_attempt_at = new Date(Date.now() - 1000);
    await job.save();

    fakeImageKit.state.deleteErrors.push(new Error("x".repeat(600)));
    await worker.processJobs();

    const failed = await db.ImageDeletionJob.findOne({
        where: { file_id: "long_error_file" },
    });
    expect(failed.attempts).toBe(10);
    expect(failed.last_error.length).toBeLessThanOrEqual(500);
    expect(failed.last_error).toBe("x".repeat(500));
    const delayMs = new Date(failed.next_attempt_at).getTime() - Date.now();
    expect(delayMs).toBeGreaterThan(0);
    expect(delayMs).toBeLessThanOrEqual(maxBackoffMs + 5000);
});
