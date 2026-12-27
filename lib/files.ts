import "server-only";

export const MAX_BYTES = 10 * 1024 * 1024;
export const MAX_FILES = 10;

const starts = (b: Buffer, ...sig: number[]) => sig.every((v, i) => b[i] === v);
type Kind = { mime: string; ext: string[] };

/** Identifies a file from its contents, never from its name or the browser's claim. */
export function sniff(b: Buffer): Kind | null {
  if (starts(b, 0x89, 0x50, 0x4e, 0x47)) return { mime: "image/png", ext: ["png"] };
  if (starts(b, 0xff, 0xd8, 0xff)) return { mime: "image/jpeg", ext: ["jpg", "jpeg"] };
  if (b.subarray(0, 4).toString() === "GIF8") return { mime: "image/gif", ext: ["gif"] };
  if (b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return { mime: "image/webp", ext: ["webp"] };
  if (b.subarray(4, 8).toString() === "ftyp" && /^(heic|heix|mif1|msf1|hevc)/.test(b.subarray(8, 12).toString())) return { mime: "image/heic", ext: ["heic", "heif"] };
  if (b.subarray(0, 5).toString() === "%PDF-") return { mime: "application/pdf", ext: ["pdf", "ai"] };
  if (starts(b, 0x50, 0x4b, 0x03, 0x04)) return { mime: "application/zip", ext: ["zip", "docx", "xlsx", "pptx"] };
  return null;
}
function isSvg(b: Buffer) {
  return /^(\uFEFF)?\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE[^>]*>\s*)?<svg[\s>]/i.test(b.subarray(0, 2000).toString("utf8"));
}

export async function readUpload(file: File, opts: { admin: boolean; imageOnly?: boolean }) {
  if (file.size === 0) return { error: "That file is empty." };
  if (file.size > MAX_BYTES) return { error: "Files can be up to 10 MB each." };
  const data = Buffer.from(await file.arrayBuffer());
  const name = file.name.replace(/[\u0000-\u001f\u007f"\\/<>:|?*]/g, "_").slice(-120) || "file";
  const ext = name.split(".").pop()!.toLowerCase();
  const kind = sniff(data);
  if (kind && kind.ext.includes(ext) && (!opts.imageOnly || /png|jpeg|webp/.test(kind.mime))) return { data, name, mime: kind.mime };
  // Finished work can include SVG logos. They are only ever served as downloads.
  if (opts.admin && !opts.imageOnly && ext === "svg" && isSvg(data)) return { data, name, mime: "image/svg+xml" };
  return { error: opts.imageOnly ? "Use a PNG, JPG or WebP image." : "That file type isn't supported. Use PNG, JPG, GIF, WebP, HEIC, PDF, Word, Excel, PowerPoint or ZIP." };
}
