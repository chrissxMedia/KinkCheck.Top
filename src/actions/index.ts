import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "astro/zod";
import { nanoid } from "nanoid";
import { defineAction, ActionError } from "astro:actions";
import { db, getTemplateVersion } from "../db";
import { Check, checkInsertSchema } from "../db/config";
import { decodeKinkCheck, encodeKinkCheck } from "../base";

function checkId(deletionCode: string) {
    // 96 bits encoded as 16 characters in Nano ID's URL-safe alphabet.
    return createHash("sha256").update(deletionCode).digest("base64url").slice(0, 16);
}

export const server = {
    check: {
        save: defineAction({
            input: checkInsertSchema.pick({ template_id: true, template_revision: true, data: true }),
            handler: async (input) => {
                if (!input.template_revision) {
                    throw new ActionError({ code: "BAD_REQUEST", message: "template revision is required" });
                }
                const template = await getTemplateVersion(input.template_id, input.template_revision);
                if (!template) {
                    throw new ActionError({ code: "NOT_FOUND", message: `template revision ${input.template_id}@${input.template_revision} not found` });
                }

                let data: object;
                try {
                    data = encodeKinkCheck(template, decodeKinkCheck(template, input.data));
                } catch (e) {
                    throw new ActionError({ code: "BAD_REQUEST", message: `invalid data: ${e}` });
                }

                const deletionCode = nanoid();
                const id = checkId(deletionCode);

                await db.insert(Check).values({
                    id,
                    ...input,
                    created_at: new Date(),
                    user_id: null,
                    data,
                });

                return { id, deletionCode };
            },
        }),
        delete: defineAction({
            input: z.object({
                id: z.string().regex(/^[A-Za-z0-9_-]{16}$/),
                deletionCode: z.string().regex(/^[A-Za-z0-9_-]{21}(?:[A-Za-z0-9_-]{22})?$/),
            }),
            handler: async ({ id, deletionCode }) => {
                if (checkId(deletionCode) !== id) {
                    throw new ActionError({ code: "FORBIDDEN", message: "Invalid deletion code." });
                }
                await db.delete(Check).where(eq(Check.id, id));
            },
        }),
    },
};
