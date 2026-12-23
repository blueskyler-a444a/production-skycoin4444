import { TRPCError } from "@trpc/server";

const FIELD_ATOM =
  /^(?:\*|\d{1,2}|\d{1,2}-\d{1,2}|\*\/[1-9]\d?|\d{1,2}-\d{1,2}\/[1-9]\d?|[A-Za-z]{3}|[A-Za-z]{3}-[A-Za-z]{3})$/;

/**
 * Reject unbounded or untrusted cron strings before they reach any scheduler.
 * Length, charset, field count, and list size are capped so a crafted
 * `*,*,*,…` expression cannot expand without bound.
 */
export function assertSafeCronExpression(value: unknown): string {
  if (typeof value !== "string") {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "cron expression must be a string",
    });
  }

  const cron = value.trim();
  if (cron.length < 9 || cron.length > 64) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "cron expression length is invalid",
    });
  }
  if (!/^[0-9A-Za-z*,/\- ]+$/.test(cron)) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "cron expression contains unsupported characters",
    });
  }

  const fields = cron.split(/\s+/);
  if (fields.length !== 5 && fields.length !== 6) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "cron expression must have 5 or 6 fields",
    });
  }

  for (const field of fields) {
    if (field.length > 20) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "cron expression field is too long",
      });
    }
    const atoms = field.split(",");
    if (atoms.length > 8) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "cron expression list is too long",
      });
    }
    for (const atom of atoms) {
      if (!FIELD_ATOM.test(atom) || /\/0(?:$|\/)/.test(atom)) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "cron expression field is invalid",
        });
      }
    }
  }

  return cron;
}
