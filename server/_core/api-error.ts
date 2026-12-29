import type { Response } from "express";
import { apiErrorBody, codeFromHttpStatus, type ApiErrorCode } from "@shared/api-error";

export function sendApiError(res: Response, status: number, error: string, code?: ApiErrorCode) {
  res.status(status).json(apiErrorBody(code ?? codeFromHttpStatus(status), error));
}
