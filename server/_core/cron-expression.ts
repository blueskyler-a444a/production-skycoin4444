import { TRPCError } from "@trpc/server";

const FIELD_ATOM =
  /^(?:\*|\d{1,2}|\d{1,2}-\d{1,2}|\*\/[1-9]\d?|\d{1,2}-\d{1,2}\/[1-9]\d?|[A-Za-z]{3}|[A-Za-z]{3}-[A-Za-z]{3})$/;

const MONTHS = new Set(["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"]);
const DAYS = new Set(["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]);

type FieldKind = "second" | "minute" | "hour" | "day" | "month" | "dow";

function fieldKinds(count: number): FieldKind[] {
  return count === 6
    ? ["second", "minute", "hour", "day", "month", "dow"]
    : ["minute", "hour", "day", "month", "dow"];
}

function bounds(kind: FieldKind): { min: number; max: number; names?: Set<string> } {
  switch (kind) {
    case "second":
    case "minute":
      return { min: 0, max: 59 };
    case "hour":
      return { min: 0, max: 23 };
    case "day":
      return { min: 1, max: 31 };
    case "month":
      return { min: 1, max: 12, names: MONTHS };
    case "dow":
      return { min: 0, max: 7, names: DAYS };
  }
}

function invalid(message: string): never {
  throw new TRPCError({ code: "BAD_REQUEST", message });
}

function assertAtomInRange(atom: string, kind: FieldKind): void {
  const { min, max, names } = bounds(kind);
  if (atom === "*") return;

  const stepMatch = atom.match(/^(.*?)\/([1-9]\d?)$/);
  const body = stepMatch ? stepMatch[1] : atom;
  const step = stepMatch ? Number(stepMatch[2]) : null;
  if (step !== null && (step < 1 || step > max)) {
    invalid("cron expression field is invalid");
  }

  if (body === "*") return;

  const range = body.split("-");
  if (range.length === 1) {
    assertValueInRange(range[0], min, max, names);
    return;
  }
  if (range.length === 2) {
    const start = parseCronValue(range[0], names);
    const end = parseCronValue(range[1], names);
    if (start === null || end === null || start < min || end > max || start > end) {
      invalid("cron expression field is invalid");
    }
    return;
  }
  invalid("cron expression field is invalid");
}

function parseCronValue(value: string, names?: Set<string>): number | null {
  if (/^\d{1,2}$/.test(value)) return Number(value);
  if (names?.has(value.toUpperCase())) return 1;
  return null;
}

function assertValueInRange(value: string, min: number, max: number, names?: Set<string>): void {
  if (names?.has(value.toUpperCase())) return;
  if (!/^\d{1,2}$/.test(value)) invalid("cron expression field is invalid");
  const numeric = Number(value);
  if (numeric < min || numeric > max) invalid("cron expression field is invalid");
}

/**
 * Reject unbounded or untrusted cron strings before they reach any scheduler.
 * Length, charset, field count, list size, and numeric ranges are capped so a
 * crafted `*,*,*,…` expression cannot expand without bound.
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

  const kinds = fieldKinds(fields.length);
  for (const [index, field] of fields.entries()) {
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
      assertAtomInRange(atom, kinds[index]!);
    }
  }

  return cron;
}
