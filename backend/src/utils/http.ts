export class HttpError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
    this.name = "HttpError";
  }
}

export const badRequest = (message: string, details?: unknown) =>
  new HttpError(400, message, details);
export const unauthorized = (message = "Silakan login terlebih dahulu") =>
  new HttpError(401, message);
export const forbidden = (message = "Akses ditolak", details?: unknown) =>
  new HttpError(403, message, details);
export const notFound = (message = "Data tidak ditemukan") =>
  new HttpError(404, message);
