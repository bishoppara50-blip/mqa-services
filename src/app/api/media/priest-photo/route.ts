import { v2 as cloudinary } from "cloudinary";
import { NextResponse } from "next/server";
import type { UploadApiResponse } from "cloudinary";

const maxFileSize = 5 * 1024 * 1024;
const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(request: Request) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    return NextResponse.json({ error: "Cloudinary is not configured" }, { status: 503 });
  }

  const formData = await request.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a priest photo to upload" }, { status: 400 });
  if (!allowedTypes.has(file.type)) return NextResponse.json({ error: "Use a JPG, PNG, or WebP image" }, { status: 415 });
  if (file.size === 0 || file.size > maxFileSize) {
    return NextResponse.json({ error: "The image must be smaller than 5 MB" }, { status: 413 });
  }

  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });
  const buffer = Buffer.from(await file.arrayBuffer());

  try {
    const uploaded = await new Promise<UploadApiResponse>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: "catholic-parish-connect/priests",
          resource_type: "image",
          allowed_formats: ["jpg", "jpeg", "png", "webp"],
          transformation: [{ width: 1200, height: 1200, crop: "limit" }],
        },
        (error, result) => {
          if (error) {
            reject(error);
            return;
          }
          if (!result) {
            reject(new Error("Cloudinary returned no upload result"));
            return;
          }
          resolve(result);
        },
      );
      stream.end(buffer);
    });

    return NextResponse.json({ url: uploaded.secure_url });
  } catch (error) {
    console.error("Unable to upload priest photo to Cloudinary", error);
    return NextResponse.json({ error: "Photo upload failed. Check Cloudinary configuration and try again." }, { status: 502 });
  }
}
