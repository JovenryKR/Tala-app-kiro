export class AppError extends Error {
  status: number; code: string; details?: unknown;
  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message); this.status = status; this.code = code; this.details = details;
  }
}
/** Same answer whether the record is missing or merely not yours. */
export const notFound = () => new AppError(404, 'not_found', 'That record was not found, or you do not have access to it.');
export const forbidden = (m = 'Your role does not allow this action.') => new AppError(403, 'forbidden', m);
export const invalid = (m: string, details?: unknown) => new AppError(422, 'invalid', m, details);
export const conflict = (m: string, details?: unknown) => new AppError(409, 'conflict', m, details);
