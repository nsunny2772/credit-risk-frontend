import type { DocumentFileMetadataInput } from "@src/types/legacy-services.types";

export const documentFileMetadata = async ({
  file,
  kind,
}: DocumentFileMetadataInput) => {
  if (file.size < 1 || file.size > 20 * 1024 * 1024)
    throw new Error("Choose a nonempty file no larger than 20 MB");
  const extension = file.name.split(".").at(-1)?.toLowerCase();
  const types: Record<string, string> = {
    pdf: "application/pdf",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    csv: "text/csv",
  };
  const mediaType = types[extension ?? ""];
  if (!mediaType || (kind === "policy" && mediaType !== "application/pdf"))
    throw new Error(
      kind === "policy"
        ? "Choose a PDF policy document"
        : "Choose a PDF, PNG, JPEG or CSV document",
    );
  const digest = await crypto.subtle.digest(
    "SHA-256",
    await file.arrayBuffer(),
  );
  const sha256 = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  return { fileName: file.name, mediaType, byteSize: file.size, sha256 };
};
