// lib/supabaseClient.ts
import { createClient } from "@supabase/supabase-js";

// 🔑 ตั้งค่าจาก .env
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string;

// 🌐 สร้าง Supabase client
export const supabase = createClient(supabaseUrl, supabaseKey);

/**
 * 📦 อัปโหลดไฟล์ไปยัง Supabase Storage
 * @param file ไฟล์ที่จะอัปโหลด
 * @param bucket ชื่อ bucket (default: "myrun_bucket")
 * @returns public URL ของไฟล์ หรือ null ถ้าอัปโหลดไม่สำเร็จ
 */
export async function uploadToSupabase(file: File, bucket = "myrun_bucket") {
  try {
    // เปลี่ยนชื่อไฟล์ให้ปลอดภัย
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const fileName = `${Date.now()}_${safeName}`;

    // อัปโหลดไฟล์
    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(fileName, file, { cacheControl: "3600", upsert: false });

    if (uploadError) {
      console.error("❌ Upload error:", uploadError.message);
      return null;
    }

    // ดึง public URL
    const { data } = supabase.storage.from(bucket).getPublicUrl(fileName);
    return data?.publicUrl ?? null;
  } catch (err) {
    console.error("⚠️ Unexpected upload error:", err);
    return null;
  }
}
