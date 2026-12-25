import { randomUUID } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";

export function signProductUpload(_req, res) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim() || "";
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim() || "";
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim() || "";
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET?.trim() || "";

  if (!cloudName || !apiKey || !apiSecret) {
    return res.status(503).json({ message: "Product uploads are not configured." });
  }

  // Sign only server-selected parameters so callers cannot overwrite other assets.
  const params = {
    timestamp: Math.floor(Date.now() / 1000),
    public_id: `kadak/products/${randomUUID()}`,
    overwrite: "false",
    ...(uploadPreset ? { upload_preset: uploadPreset } : {}),
  };

  try {
    const signature = cloudinary.utils.api_sign_request(params, apiSecret);
    res.set("Cache-Control", "no-store");
    return res.json({
      uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      fields: {
        ...params,
        api_key: apiKey,
        signature,
      },
    });
  } catch (error) {
    console.error("Failed to sign product upload:", error);
    return res.status(500).json({ message: "Failed to sign product upload." });
  }
}
