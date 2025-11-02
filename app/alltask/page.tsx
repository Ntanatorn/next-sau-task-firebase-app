"use client";

import { useState, useEffect } from "react";
import { db } from "../../lib/firebaseConfig";
import { collection, getDocs, deleteDoc, doc, Timestamp } from "firebase/firestore";
import Image from "next/image";
import Link from "next/link";
import Footer from "@/components/Footer";
import { supabase } from "../../lib/supabaseClient";

type Task = {
  id: string;
  title: string;
  detail: string;
  image_url: string | null;
  is_completed: boolean;
  created_at: Timestamp | string;
  updated_at: Timestamp | string;
};

export default function AllTaskPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const validUrl = (url: string) => url && url.startsWith("http");

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const querySnapshot = await getDocs(collection(db, "task_cl"));
      const taskList: Task[] = [];
      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data() as Omit<Task, "id">;
        taskList.push({ id: docSnap.id, ...data });
      });
      setTasks(taskList);
      setError(null);
    } catch (err: any) {
      console.error("Error fetching tasks:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const handleDelete = async (id: string, imageUrl?: string) => {
    const confirmDelete = confirm("แน่ใจหรือไม่ว่าจะลบงานนี้?");
    if (!confirmDelete) return;

    setDeletingId(id);
    try {
      // ลบงานจาก Firestore
      await deleteDoc(doc(db, "task_cl", id));

      // ลบไฟล์รูปจาก Supabase ถ้ามี
      if (imageUrl && validUrl(imageUrl)) {
        const fileName = imageUrl.split("/").pop() || "";
        if (fileName) {
          const { error } = await supabase.storage.from("myrun_bucket").remove([fileName]);
          if (error) console.warn("❌ Failed to delete image from Supabase:", error.message);
        }
      }

      alert("ลบงานสำเร็จ");
      fetchTasks();
    } catch (err: any) {
      console.error(err);
      alert("เกิดข้อผิดพลาดในการลบงาน: " + err.message);
    } finally {
      setDeletingId(null);
    }
  };

  const renderDate = (ts: Timestamp | string) => {
    if (!ts) return "-";
    if (typeof ts === "string") return new Date(ts).toLocaleDateString();
    return new Date(ts.seconds * 1000).toLocaleDateString();
  };

  return (
    <div className="flex flex-col items-center">
      <h1 className="mt-10 text-2xl font-bold text-red-700">Task Manager</h1>
      <h2 className="text-lg text-red-700">บันทึกงานที่คุณทำ</h2>

      <div className="flex justify-end w-10/12">
        <Link
          href="/add-task"
          className="bg-green-500 px-8 py-1 rounded mt-5 text-gray-800 hover:bg-purple-500"
        >
          เพิ่มงานใหม่
        </Link>
      </div>

      {error && <p className="text-red-600 mt-3">เกิดข้อผิดพลาด: {error}</p>}

      {loading ? (
        <p className="mt-5 text-center w-10/12">กำลังโหลดข้อมูล...</p>
      ) : (
        <div className="overflow-x-auto w-10/12 mt-5">
          <table className="w-full border border-black border-collapse">
            <thead>
              <tr className="bg-gray-200">
                <th className="border border-black p-2">รูป</th>
                <th className="border border-black p-2">ชื่อเรื่อง</th>
                <th className="border border-black p-2">รายละเอียด</th>
                <th className="border border-black p-2">สถานะ</th>
                <th className="border border-black p-2">วันที่สร้าง</th>
                <th className="border border-black p-2">ACTION</th>
              </tr>
            </thead>
            <tbody>
              {tasks.length ? (
                tasks.map((task) => (
                  <tr key={task.id} className="text-center">
                    <td className="border border-black p-2">
                      {task.image_url && validUrl(task.image_url) ? (
                        <Image
                          src={task.image_url}
                          alt="Task Image"
                          width={50}
                          height={50}
                          style={{ objectFit: "cover", width: "auto", height: "auto" }}
                        />
                      ) : (
                        <span>ไม่มีรูป</span>
                      )}
                    </td>
                    <td className="border border-black p-2">{task.title ?? "-"}</td>
                    <td className="border border-black p-2">{task.detail ?? "-"}</td>
                    <td className="border border-black p-2">
                      {task.is_completed ? "✅ เสร็จแล้ว" : "❌ ยังไม่เสร็จ"}
                    </td>
                    <td className="border border-black p-2">{renderDate(task.created_at)}</td>
                    <td className="border border-black p-2">
                      <div className="flex justify-center items-center gap-4">
                        <Link
                          href={`/updatetask/${task.id}`}
                          className="text-blue-500 hover:underline"
                        >
                          แก้ไข
                        </Link>
                        <button
                          onClick={() => handleDelete(task.id, task.image_url || undefined)}
                          disabled={deletingId === task.id}
                          className="text-red-600 hover:underline disabled:opacity-50"
                        >
                          {deletingId === task.id ? "กำลังลบ..." : "ลบ"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="text-center p-4">
                    ไม่มีข้อมูลงาน
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      <Footer />
    </div>
  );
}
