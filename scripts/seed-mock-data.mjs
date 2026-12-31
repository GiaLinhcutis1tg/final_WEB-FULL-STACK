import "dotenv/config";
import { readFile } from "node:fs/promises";
import mongoose from "mongoose";

const dataDirectory = new URL("../data/mock-data/", import.meta.url);
const dryRun = process.argv.includes("--dry-run");

function fromExtendedJson(value) {
  if (Array.isArray(value)) return value.map(fromExtendedJson);
  if (!value || typeof value !== "object") return value;
  if (Object.keys(value).length === 1 && typeof value.$oid === "string") return new mongoose.Types.ObjectId(value.$oid);
  if (Object.keys(value).length === 1 && value.$date !== undefined) return new Date(value.$date);
  if (Object.keys(value).length === 1 && value.$numberInt !== undefined) return Number(value.$numberInt);
  if (Object.keys(value).length === 1 && value.$numberLong !== undefined) return Number(value.$numberLong);
  if (Object.keys(value).length === 1 && value.$numberDouble !== undefined) return Number(value.$numberDouble);
  return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, fromExtendedJson(child)]));
}

async function readCollection(filename) {
  const contents = await readFile(new URL(filename, dataDirectory), "utf8");
  const docs = fromExtendedJson(JSON.parse(contents));
  if (!Array.isArray(docs)) throw new Error(`${filename} không chứa JSON array.`);
  return docs.map(({ __v: _version, ...doc }) => doc);
}

async function main() {
  const [users, rawTeachers, rawPositions] = await Promise.all([
    readCollection("school.users.json"),
    readCollection("school.teachers.json"),
    readCollection("school.teacherpositions.json"),
  ]);

  const userById = new Map(users.map(user => [String(user._id), user]));
  const teachers = rawTeachers
    .filter(teacher => userById.get(String(teacher.userId))?.role === "TEACHER")
    .map(teacher => {
      const { teacherPositionsId, ...rest } = teacher;
      return {
        ...rest,
        teacherPositionsIds: teacherPositionsId ?? teacher.teacherPositionsIds ?? [],
        isDeleted: false,
      };
    });
  const positions = rawPositions.map(position => ({ ...position, isDeleted: false }));
  const skippedOrphans = rawTeachers.length - teachers.length;

  console.log(`Dữ liệu nguồn: ${users.length} users, ${rawTeachers.length} teachers, ${positions.length} vị trí.`);
  console.log(`Sẽ nạp: ${users.length} users, ${teachers.length} teachers, ${positions.length} vị trí; bỏ qua ${skippedOrphans} teacher không có user TEACHER hợp lệ.`);
  console.log("Các bản ghi mẫu được khôi phục isDeleted=false để hiện trên giao diện.");
  if (dryRun) {
    console.log("Dry run hoàn tất; không kết nối hoặc ghi MongoDB.");
    return;
  }

  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) throw new Error("Thiếu MONGODB_URI. Tạo file .env trước khi nạp dữ liệu.");
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });

  const db = mongoose.connection.db;
  if (!db) throw new Error("Không mở được database MongoDB.");
  const usersCollection = db.collection("users");
  const teachersCollection = db.collection("teachers");
  const positionsCollection = db.collection("teacherPositions");

  async function ensureNoUniqueConflict(collection, docs, field, label) {
    const values = [...new Set(docs.map(doc => doc[field]).filter(value => typeof value === "string" && value.length > 0))];
    const ids = docs.map(doc => doc._id);
    if (!values.length) return;
    const conflict = await collection.findOne({ [field]: { $in: values }, _id: { $nin: ids } }, { projection: { _id: 1 } });
    if (conflict) throw new Error(`Có ${label} trùng trong database với một _id khác. Dùng database trống riêng cho dữ liệu demo để không ghi đè dữ liệu hiện có.`);
  }

  await ensureNoUniqueConflict(usersCollection, users, "email", "email");
  await ensureNoUniqueConflict(teachersCollection, teachers, "code", "mã giáo viên");
  await ensureNoUniqueConflict(positionsCollection, positions, "code", "mã vị trí");

  async function upsert(collection, docs) {
    if (!docs.length) return;
    await collection.bulkWrite(docs.map(doc => ({
      replaceOne: { filter: { _id: doc._id }, replacement: doc, upsert: true },
    })), { ordered: true });
  }

  try {
    await upsert(positionsCollection, positions);
    await upsert(usersCollection, users);
    await upsert(teachersCollection, teachers);
    console.log("Đã nạp dữ liệu mẫu MongoDB thành công. Có thể mở lại trang quản lý giáo viên.");
  } finally {
    await mongoose.disconnect();
  }
}

main().catch(async error => {
  console.error("Không thể nạp dữ liệu mẫu:", error instanceof Error ? error.message : error);
  await mongoose.disconnect().catch(() => undefined);
  process.exitCode = 1;
});
