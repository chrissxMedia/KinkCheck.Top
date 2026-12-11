import { type check, Check, checkSelectSchema } from "./config";
import { eq, type EmptyRelations } from "drizzle-orm";
import type { template, template_revision } from "../zod";
import { getEntry } from "astro:content";
import { drizzle, type NodeSQLiteDatabase } from "drizzle-orm/node-sqlite";
import { migrate } from "drizzle-orm/node-sqlite/migrator";
import { closeSync, existsSync, fsyncSync, lstatSync, mkdtempSync, openSync, readdirSync, renameSync, rmSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { backup } from "node:sqlite";
import { KCT_DATABASE_FILE, GIT_SHA } from "astro:env/server";

const BACKUP_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;

function pruneOldBackups(file: string, keepBackup?: string) {
    const dir = dirname(file);
    const prefix = `${basename(file)}.`;
    const keepName = keepBackup ? basename(keepBackup) : undefined;
    const cutoff = Date.now() - BACKUP_MAX_AGE_MS;

    for (const entry of readdirSync(dir)) {
        if (entry === keepName || !entry.startsWith(prefix) || !entry.endsWith(".bak")) continue;
        if (entry.length <= prefix.length + ".bak".length) continue;
        const path = join(dir, entry);
        let stat;
        try {
            stat = lstatSync(path);
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code === "ENOENT") continue;
            throw error;
        }
        if (stat.isFile() && stat.mtimeMs < cutoff) {
            rmSync(path, { force: true });
        }
    }
}

async function openDb(): Promise<NodeSQLiteDatabase<EmptyRelations>> {
    const file = KCT_DATABASE_FILE;
    const existed = existsSync(file);
    const db = drizzle(file);
    db.$client.exec("PRAGMA busy_timeout = 5000");
    let backupFile: string | undefined;
    if (existed && GIT_SHA) {
        backupFile = `${file}.${GIT_SHA.substring(0, 7)}.bak`;
        if (!existsSync(backupFile)) {
            const temporaryDir = mkdtempSync(`${backupFile}.`);
            const temporaryFile = `${temporaryDir}/backup.db`;
            try {
                await backup(db.$client, temporaryFile);
                const backupFd = openSync(temporaryFile, "r");
                try {
                    fsyncSync(backupFd);
                } finally {
                    closeSync(backupFd);
                }
                if (!existsSync(backupFile)) {
                    renameSync(temporaryFile, backupFile);
                }
            } finally {
                rmSync(temporaryDir, { recursive: true, force: true });
            }
        }
        for (const path of [backupFile, dirname(backupFile)]) {
            const fd = openSync(path, "r");
            try {
                fsyncSync(fd);
            } finally {
                closeSync(fd);
            }
        }
    }
    db.$client.exec("PRAGMA journal_mode = WAL");
    migrate(db, { migrationsFolder: "migrations" });
    if (existed) {
        pruneOldBackups(file, backupFile);
    }
    return db;
}

export const db = await openDb();
await db.insert(Check).values([
    {
        id: "test",
        template_id: "kcc",
        template_revision: "0.8",
        created_at: new Date("2026-08-03T12:34:00.000Z"),
        data: { "ratings": [[1, 1.5], [2, 2.5], [3, 3.5]] },
    },
]).onConflictDoNothing();

export async function getTemplate(id: string): Promise<template | null> {
    const e = await getEntry("templates", id);
    return e ? e.data : null;
}

/** Falsy revision resolves to the current (most recent) one. */
export async function getTemplateVersion(id: string, revision?: string | null):
    Promise<template & template_revision | null> {
    const t = await getTemplate(id);
    if (!t) return null;
    const rs = revision ? t.revisions.filter((r) => r.revision === revision) : t.revisions;
    return rs.length ? { ...t, ...rs[0] } : null;
}

export async function getCheck(id: string): Promise<check | null> {
    const checks = await db.select().from(Check).where(eq(Check.id, id));
    return checks.length ? checkSelectSchema.parse(checks[0]) : null;
}
