import { type FileMetaType, MimeExtension } from "../constants/network";

/**
 * Extracts filename and MIME type from a file URL/path using `MimeExtension`.
 */
export const deriveFileMeta = (uri: string): FileMetaType => {
  if (!uri) {
    return {
      fileName: "",
      mimeType: "",
    };
  }

  const fileName = uri.split("/").pop() || "file";
  const extension = fileName.split(".").pop()?.toUpperCase() || "";

  const mimeType = Object.prototype.hasOwnProperty.call(MimeExtension, extension)
    ? MimeExtension[extension as keyof typeof MimeExtension]
    : "application/octet-stream";

  return { fileName, mimeType };
};

/**
 * Fetches a URI/object URL and returns its `Blob`.
 */
export const convertToBlob = async (uri: string) => {
  const response = await fetch(uri);
  const blob = await response?.blob();
  return blob;
};
