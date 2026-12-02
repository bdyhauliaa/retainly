import multer from "multer";
import { HttpError } from "../utils/http";

const MAX_SIZE_BYTES = 20 * 1024 * 1024;

export const uploadCsv = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE_BYTES },
  fileFilter: (_req, file, callback) => {
    const isCsv =
      file.originalname.toLowerCase().endsWith(".csv") ||
      file.mimetype.includes("csv") ||
      file.mimetype === "text/plain";

    if (!isCsv) {
      callback(new HttpError(400, "File harus berformat .csv"));
      return;
    }

    callback(null, true);
  },
});
