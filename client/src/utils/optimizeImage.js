// Injects Cloudinary transforms (auto format, auto quality, width) when URL is from Cloudinary.
// Non-Cloudinary URLs pass through unchanged so placeholders work seamlessly.
export function optimizeImage(url, width = 600) {
  if (!url) return null;
  if (url.includes("res.cloudinary.com") && url.includes("/upload/")) {
    if (url.includes("/upload/f_auto,")) return url;
    return url.replace("/upload/", `/upload/f_auto,q_auto,c_limit,w_${width}/`);
  }
  return url;
}
