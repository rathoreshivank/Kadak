import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { v2 as cloudinary } from "cloudinary";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

if (!cloudName || !apiKey || !apiSecret) {
  console.error("Missing CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET in server/.env");
  process.exit(1);
}

cloudinary.config({
  cloud_name: cloudName,
  api_key: apiKey,
  api_secret: apiSecret,
  secure: true,
});

// Reads manifest path from CLI arg (or defaults to ./uploadManifest.json)
const manifestPath = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.resolve(__dirname, "uploadManifest.json");
const outputPath = path.resolve(__dirname, "catalogImages.json");

const manifest = JSON.parse(await fs.readFile(manifestPath, "utf8"));
const uploaded = {};

console.log(`Uploading ${manifest.length} curated catalog images to Cloudinary...`);

for (let i = 0; i < manifest.length; i += 1) {
  const { id, filePath } = manifest[i];
  const result = await cloudinary.uploader.upload(filePath, {
    public_id: `kadak/catalog/${id}`,
    overwrite: true,
    invalidate: true,
    resource_type: "image",
  });
  uploaded[id] = result.secure_url;
  console.log(`[${i + 1}/${manifest.length}] ${id} -> ${result.secure_url}`);
}

await fs.writeFile(outputPath, `${JSON.stringify(uploaded, null, 2)}\n`, "utf8");
console.log(`Saved ${Object.keys(uploaded).length} Cloudinary URLs to ${outputPath}`);
