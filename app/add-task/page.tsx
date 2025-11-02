"use client";

import Image from "next/image";
import taskImage from "../../assets/images/task.png";
import Link from "next/link";
import Footer from "@/components/Footer";
import { useState } from "react";

// 🔥 Firebase สำหรับ Firestore
import { db } from "../../lib/firebaseConfig";
import { collection, addDoc, Timestamp } from "firebase/firestore";

// 📦 Supabase สำหรับเก็บรูปภาพ
import { supabase } from "@/lib/supabaseClient";

export default function AddTaskPage() {
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [isCompleted, setIsCompleted] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [loading, setLoading] = useState(false);

  // เลือกรูป
  const handleSelectImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleUploadAndSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title || !detail) {
      alert("กรุณากรอกข้อมูลให้ครบถ้วน");
      return;
    }

    setLoading(true);
    let imageUrl: string | null = null;

    try {
      // อัปโหลดรูปไป myrun_bucket
      if (imageFile) {
        const safeName = imageFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const fileName = `${Date.now()}_${safeName}`;
        const { error: uploadError } = await supabase.storage
          .from("myrun_bucket")
          .upload(fileName, imageFile);

        if (uploadError) {
          console.error(uploadError.message);
          alert("อัปโหลดรูปไม่สำเร็จ");
          setLoading(false);
          return;
        }

        const { data } = supabase.storage.from("myrun_bucket").getPublicUrl(fileName);
        imageUrl = data?.publicUrl ?? "";
      }

      // เพิ่มข้อมูลลง Firestore collection: task_cl
      await addDoc(collection(db, "task_cl"), {
        title,
        detail,
        image_url: imageUrl,
        is_completed: isCompleted,
        created_at: Timestamp.now(),
        updated_at: Timestamp.now(),
      });

      alert("บันทึกงานเรียบร้อย 🎉");
      window.location.href = "/alltask";
    } catch (err) {
      console.error(err);
      alert("เกิดข้อผิดพลาดในการบันทึก กรุณาลองใหม่อีกครั้ง");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center pb-30">
      <Image className="mt-20" src={taskImage} alt="Task" width={120} priority />
      <h1 className="mt-8 text-2xl font-bold text-red-700">Task Tracker</h1>
      <h2 className="mt-2 text-lg text-red-700">เพิ่มงานใหม่</h2>

      <div className="w-3xl border border-gray-500 p-10 mx-auto rounded-xl mt-5">
        <h1 className="text-xl font-bold text-center">➕ เพิ่มงานใหม่</h1>

        <form onSubmit={handleUploadAndSave} className="w-full space-y-4">
          {/* Title */}
          <div>
            <label>ชื่องาน</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full border rounded-lg p-2"
              placeholder="เช่น ทำรายงานส่งอาจารย์"
              required
            />
          </div>

          {/* Detail */}
          <div>
            <label>รายละเอียดงาน</label>
            <textarea
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
              className="w-full border rounded-lg p-2"
              rows={3}
              required
            />
          </div>

          {/* Status */}
          <div>
            <label className="block mb-1 font-medium">สถานะ</label>
            <select
              value={isCompleted ? "true" : "false"}
              onChange={(e) => setIsCompleted(e.target.value === "true")}
              className="w-full border rounded-lg p-2"
            >
              <option value="false">ยังไม่เสร็จ</option>
              <option value="true">เสร็จแล้ว</option>
            </select>
          </div>

          {/* Image Upload */}
          <div>
            <label className="block mb-1 font-medium">แนบรูปภาพ (ถ้ามี)</label>
            <input
              id="fileInput"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleSelectImage}
            />
            <label
              htmlFor="fileInput"
              className="inline-block bg-green-500 text-white px-4 py-2 rounded cursor-pointer hover:bg-purple-500"
            >
              เลือกรูป
            </label>
            {imagePreview && (
              <Image
                src={imagePreview}
                alt="preview"
                width={150}
                height={150}
                style={{ objectFit: "cover" }}
                className="mt-2 rounded"
              />
            )}
          </div>

          {/* Submit Button */}
          <div>
            <button
              type="submit"
              disabled={loading}
              className={`w-full ${loading ? "bg-gray-400" : "bg-green-500 hover:bg-purple-400"} text-white px-4 py-2 rounded`}
            >
              {loading ? "กำลังบันทึก..." : "บันทึกงาน"}
            </button>
          </div>
        </form>

        <Link
          href="/alltask"
          className="text-blue-500 w-full text-center mt-5 block hover:text-blue-600"
        >
          กลับไปหน้าหลัก
        </Link>
      </div>

      <Footer />
    </div>
  );
}
