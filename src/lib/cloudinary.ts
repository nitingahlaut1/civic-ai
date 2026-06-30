import { v2 as cloudinary } from "cloudinary";

// Configure from CLOUDINARY_URL environment variable (auto-parsed)
cloudinary.config({
  secure: true,
});

export async function uploadImage(
  file: File,
  folder: string = "civicai"
): Promise<string> {
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  try {
    return await new Promise<string>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: "image",
          transformation: [
            { width: 1200, height: 800, crop: "limit" },
            { quality: "auto", fetch_format: "auto" },
          ],
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result!.secure_url);
        }
      );

      const readable = new (require("stream").Readable)();
      readable.push(buffer);
      readable.push(null);
      readable.pipe(uploadStream);
    });
  } catch (error) {
    console.warn("Cloudinary upload failed, using local public fallback:", error);
    try {
      const fs = require("fs");
      const path = require("path");
      
      const uploadsDir = path.join(process.cwd(), "public", "uploads");
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }
      
      const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
      const filename = `${Date.now()}-${sanitizedName}`;
      const filePath = path.join(uploadsDir, filename);
      
      fs.writeFileSync(filePath, buffer);
      return `/uploads/${filename}`;
    } catch (localErr) {
      console.error("Local fallback upload failed:", localErr);
      throw error;
    }
  }
}

export async function uploadProfileImage(file: File): Promise<string> {
  return uploadImage(file, "civicai/profiles");
}

export default cloudinary;
