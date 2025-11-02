"use client";

import Image from "next/image";
import taskImage from "../../../assets/images/task.png";
import Link from "next/link";
import Footer from "@/components/Footer";
import { useState, useEffect } from "react";
import { db } from "../../../lib/firebaseConfig";
import { doc, getDoc, updateDoc, Timestamp } from "firebase/firestore";
import { uploadToSupabase } from "@/lib/supabaseClient"; // เรียกฟังก์ชันที่เราเตรียมไว้
import { useRouter, useParams } from "next/navigation";

export default function UpdateTaskPage() {
  const router = useRouter();
  const { id } = useParams();

  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [isCompleted, setIsCompleted] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");

  // 🔹 โหลดข้อมูล task
  useEffect(() => {
    if (!id) return;

    const fetchTask = async () => {
      const docRef = doc(db, "task_cl", id as string);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        alert("ไม่พบข้อมูลงานนี้");
        router.push("/alltask");
        return;
      }

      const data = docSnap.data();
      setTitle(data.title);
      setDetail(data.detail);
      setIsCompleted(data.is_completed);
      setImagePreview(data.image_url || "");
    };

    fetchTask();
  }, [id, router]);

  // 🔹 เลือกรูป
  const handleSelectImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  // 🔹 อัปเดต task
  const handleUpdateTask = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!id) return;

    let imageUrl = imagePreview;

    // อัปโหลดรูปใหม่ถ้ามี
    if (imageFile) {
      const uploadedUrl = await uploadToSupabase(imageFile);
      if (!uploadedUrl) {
        alert("อัปโหลดรูปไม่สำเร็จ");
        return;
      }
      imageUrl = uploadedUrl;
    }

    try {
      const docRef = doc(db, "task_cl", id as string);
      await updateDoc(docRef, {
        title,
        detail,
        image_url: imageUrl,
        is_completed: isCompleted,
        updated_at: Timestamp.now(),
      });

      alert("อัปเดตงานเรียบร้อยแล้ว");
      router.push("/alltask");
    } catch (err) {
      console.error(err);
      alert("เกิดข้อผิดพลาดในการอัปเดต");
    }
  };

  return (
    <>
      <div className="flex flex-col items-center pb-30">
        <Image className="mt-20" src={taskImage} alt="Task" width={120} priority />
        <h1 className="mt-8 text-2xl font-bold text-red-700">My Task Tracker</h1>
        <h2 className="mt-2 text-lg text-red-700">แก้ไขข้อมูลงาน</h2>

        <div className="w-3xl border border-gray-500 p-10 mx-auto rounded-xl mt-5">
          <h1 className="text-xl font-bold text-center">✏️ แก้ไขงาน</h1>

          <form onSubmit={handleUpdateTask} className="w-full space-y-4">
            <div>
              <label>ชื่อเรื่อง</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full border rounded-lg p-2"
                required
              />
            </div>

            <div>
              <label>รายละเอียด</label>
              <textarea
                value={detail}
                onChange={(e) => setDetail(e.target.value)}
                className="w-full border rounded-lg p-2"
                rows={4}
                required
              />
            </div>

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

            <div>
              <label className="block mb-1 font-medium">รูปภาพ</label>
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
                เลือกรูปใหม่
              </label>
              {imagePreview && (
                <Image
                  src={imagePreview}
                  alt="preview"
                  width={150}
                  height={0} // auto
                  style={{ height: "auto", objectFit: "contain" }}
                  className="mt-2"
                />
              )}
            </div>

            <div>
              <button
                type="submit"
                className="w-full bg-green-500 text-white px-4 py-2 rounded hover:bg-purple-400"
              >
                อัปเดตงาน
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
    </>
  );
}
