"use strict";

function createLazySweepMiddleware(worker) {
    return (req, res, next) => {
        if (worker && typeof worker.maybeTriggerLazy === "function") {
            try {
                worker.maybeTriggerLazy();
            } catch {
                // lazy sweep tidak boleh mengganggu request
            }
        }
        next();
    };
}

module.exports = { createLazySweepMiddleware };
