export class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "HttpError";
  }
}

export const badRequest = (message: string) => new HttpError(400, message);
export const unauthorized = (message = "Silakan login terlebih dahulu") =>
  new HttpError(401, message);
export const notFound = (message = "Data tidak ditemukan") =>
  new HttpError(404, message);
