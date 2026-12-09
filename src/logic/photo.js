function extensionOf(value) {
  const match = String(value || "").toLowerCase().match(/\.([a-z0-9]{1,8})(?:$|[?#])/);
  return match ? match[1] : "";
}

function photoFileKind(asset) {
  const mime = String(asset && asset.mimeType || "").toLowerCase().split(";")[0].trim();
  if (mime === "image/jpeg" || mime === "image/jpg") return "JPEG";
  if (mime === "image/heic" || mime === "image/heif") return "HEIC";
  if (mime === "image/png") return "PNG";
  if (mime) return "other";
  const ext = extensionOf(asset && asset.fileName) || extensionOf(asset && asset.uri);
  if (ext === "jpg" || ext === "jpeg") return "JPEG";
  if (ext === "heic" || ext === "heif") return "HEIC";
  if (ext === "png") return "PNG";
  if (ext) return "other";
  return "";
}

module.exports = { extensionOf, photoFileKind };
