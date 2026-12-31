import { randomInt } from "node:crypto";
import { Router, type Request, type Response } from "express";
import mongoose, { Schema, Types } from "mongoose";
import { connectMongo } from "./mongo";

export const teacherApi = Router();

type Degree = { type: string; school: string; major: string; year: number | null; isGraduated: boolean };

const UserSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 160 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 320 },
  phoneNumber: { type: String, required: true, trim: true, maxlength: 32 },
  address: { type: String, required: true, trim: true, maxlength: 500 },
  identity: { type: String, required: true, trim: true, maxlength: 32 },
  dob: { type: Date, required: true },
  role: { type: String, enum: ["STUDENT", "TEACHER", "ADMIN"], default: "TEACHER" },
  isDeleted: { type: Boolean, default: false },
}, { timestamps: true, versionKey: false, collection: "users" });

const PositionSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 160 },
  code: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 40 },
  des: { type: String, required: true, trim: true, maxlength: 5000 },
  isActive: { type: Boolean, default: true },
  isDeleted: { type: Boolean, default: false },
}, { timestamps: true, versionKey: false, collection: "teacherPositions" });

const TeacherSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "TeacherUser", required: true, unique: true },
  isActive: { type: Boolean, default: true },
  isDeleted: { type: Boolean, default: false },
  code: { type: String, required: true, unique: true, match: /^\d{10}$/ },
  startDate: { type: Date, required: true },
  endDate: { type: Date, default: null },
  teacherPositionsIds: [{ type: Schema.Types.ObjectId, ref: "TeacherPosition" }],
  degrees: [{
    type: { type: String, required: true },
    school: { type: String, required: true },
    major: { type: String, required: true },
    year: { type: Number, default: null },
    isGraduated: { type: Boolean, default: false },
  }],
}, { timestamps: true, versionKey: false, collection: "teachers" });

const TeacherUser = (mongoose.models.TeacherUser || mongoose.model("TeacherUser", UserSchema)) as mongoose.Model<any>;
const TeacherPosition = (mongoose.models.TeacherPosition || mongoose.model("TeacherPosition", PositionSchema)) as mongoose.Model<any>;
const Teacher = (mongoose.models.Teacher || mongoose.model("Teacher", TeacherSchema)) as mongoose.Model<any>;

const isDuplicate = (error: unknown) => !!error && typeof error === "object" && "code" in error && (error as { code?: number }).code === 11000;
const dateOnly = (value: unknown) => value instanceof Date ? value.toISOString().slice(0, 10) : typeof value === "string" ? value.slice(0, 10) : null;
const isValidDate = (value: unknown): value is string => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
};
const nonEmpty = (value: unknown, max: number) => typeof value === "string" && value.trim().length > 0 && value.trim().length <= max;
const validEmail = (value: unknown): value is string => typeof value === "string" && value.length <= 320 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
const validPhone = (value: unknown): value is string => typeof value === "string" && /^[+\d][\d\s().-]{7,24}$/.test(value.trim());
function makeTeacherCode() { return randomInt(0, 10_000_000_000).toString().padStart(10, "0"); }
function normalizedDegrees(raw: unknown): Degree[] | null {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > 20) return null;
  const result: Degree[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") return null;
    const degree = item as Record<string, unknown>;
    const year = degree.year === "" || degree.year === null || degree.year === undefined ? null : Number(degree.year);
    if (!nonEmpty(degree.type, 100) || !nonEmpty(degree.school, 200) || !nonEmpty(degree.major, 200)) return null;
    if (year !== null && (!Number.isInteger(year) || year < 1900 || year > new Date().getFullYear() + 10)) return null;
    result.push({ type: String(degree.type).trim(), school: String(degree.school).trim(), major: String(degree.major).trim(), year, isGraduated: degree.isGraduated === true });
  }
  return result;
}
function positiveInteger(value: unknown, fallback: number) {
  const parsed = typeof value === "string" && value.trim() ? Number(value) : fallback;
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}
function sendError(res: Response, error: unknown) {
  if (isDuplicate(error)) { res.status(409).json({ message: "Email hoặc mã đã được sử dụng." }); return; }
  if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) { res.status(400).json({ message: "Dữ liệu gửi lên không hợp lệ." }); return; }
  console.error("[teacher-api] MongoDB request failed:", error instanceof Error ? error.message : "unknown");
  res.status(503).json({ message: "Không kết nối được MongoDB. Kiểm tra MONGODB_URI và trạng thái MongoDB." });
}

teacherApi.get("/teachers", async (req: Request, res: Response) => {
  const page = positiveInteger(req.query.page, 1);
  const limit = positiveInteger(req.query.limit, 10);
  if (!page || !limit || limit > 100) { res.status(400).json({ message: "page phải là số dương; limit từ 1 đến 100." }); return; }
  try {
    await connectMongo();
    const search = typeof req.query.search === "string" ? req.query.search.trim().slice(0, 120) : "";
    const filter: Record<string, unknown> = { isDeleted: false };
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const pattern = new RegExp(escaped, "i");
      const matchingUsers = await TeacherUser.find({ isDeleted: false, $or: [{ name: pattern }, { email: pattern }, { phoneNumber: pattern }, { address: pattern }] }).select("_id").lean();
      filter.$or = [{ code: pattern }, { userId: { $in: matchingUsers.map(user => user._id) } }];
    }
    const [total, rows] = await Promise.all([
      Teacher.countDocuments(filter),
      Teacher.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)
        .populate("userId", "name email phoneNumber address identity dob")
        .populate("teacherPositionsIds", "name code isActive isDeleted").lean(),
    ]);
    const data = rows.map((row: any) => ({
      id: String(row._id), code: row.code, isActive: row.isActive, startDate: dateOnly(row.startDate), endDate: dateOnly(row.endDate),
      ...((row.userId && typeof row.userId === "object") ? {
        userId: String(row.userId._id), name: row.userId.name, email: row.userId.email, phoneNumber: row.userId.phoneNumber,
        identity: row.userId.identity, dob: dateOnly(row.userId.dob), address: row.userId.address,
      } : {}),
      positions: (row.teacherPositionsIds ?? []).filter((position: any) => position && !position.isDeleted).map((position: any) => ({ id: String(position._id), name: position.name, code: position.code })),
      degrees: row.degrees ?? [],
    }));
    res.json({ data, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (error) { sendError(res, error); }
});

teacherApi.get("/teacher-positions", async (_req: Request, res: Response) => {
  try {
    await connectMongo();
    const data = await TeacherPosition.find({ isDeleted: false }).sort({ createdAt: 1 }).lean();
    res.json({ data: data.map((item: any) => ({ id: String(item._id), name: item.name, code: item.code, des: item.des, isActive: item.isActive, createdAt: item.createdAt })), total: data.length });
  } catch (error) { sendError(res, error); }
});

teacherApi.post("/teacher-positions", async (req: Request, res: Response) => {
  const { name, code, des, isActive = true } = req.body ?? {};
  if (!nonEmpty(name, 160) || !nonEmpty(code, 40) || !nonEmpty(des, 5000) || typeof isActive !== "boolean") { res.status(400).json({ message: "Vui lòng nhập tên, mã, mô tả và trạng thái hợp lệ." }); return; }
  try {
    await connectMongo();
    const created = await TeacherPosition.create({ name: name.trim(), code: code.trim().toUpperCase(), des: des.trim(), isActive });
    res.status(201).json({ data: { id: String(created._id), name: created.name, code: created.code, des: created.des, isActive: created.isActive } });
  } catch (error) { sendError(res, error); }
});

teacherApi.patch("/teacher-positions/:id", async (req: Request, res: Response) => {
  if (!Types.ObjectId.isValid(req.params.id) || typeof req.body?.isActive !== "boolean") { res.status(400).json({ message: "ID hoặc trạng thái không hợp lệ." }); return; }
  try {
    await connectMongo();
    const updated = await TeacherPosition.findOneAndUpdate({ _id: req.params.id, isDeleted: false }, { isActive: req.body.isActive }, { new: true });
    if (!updated) { res.status(404).json({ message: "Không tìm thấy vị trí công tác." }); return; }
    res.json({ data: { id: String(updated._id), isActive: updated.isActive } });
  } catch (error) { sendError(res, error); }
});

teacherApi.post("/teachers", async (req: Request, res: Response) => {
  const body = req.body ?? {};
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const phoneNumber = typeof body.phoneNumber === "string" ? body.phoneNumber.trim() : "";
  const address = typeof body.address === "string" ? body.address.trim() : "";
  const identity = typeof body.identity === "string" ? body.identity.trim() : "";
  const degrees = normalizedDegrees(body.degrees);
  const rawPositionIds: string[] = Array.isArray(body.positionIds) ? body.positionIds.map((id: unknown) => String(id)) : [];
  const positionIds = [...new Set(rawPositionIds)];
  const startDate = body.startDate ?? new Date().toISOString().slice(0, 10);
  if (!nonEmpty(name, 160) || !validEmail(email) || !validPhone(phoneNumber) || !nonEmpty(address, 500) || !nonEmpty(identity, 32) || !isValidDate(body.dob) || !isValidDate(startDate) || !degrees || positionIds.some(id => !Types.ObjectId.isValid(id))) {
    res.status(400).json({ message: "Thông tin giáo viên chưa hợp lệ. Kiểm tra họ tên, email, điện thoại, ngày sinh, địa chỉ, CCCD và học vấn." }); return;
  }
  let user: any;
  try {
    await connectMongo();
    const selectedPositions = positionIds.length
      ? await TeacherPosition.find({ _id: { $in: positionIds }, isActive: true, isDeleted: false }).select("_id name code").lean()
      : [];
    if (selectedPositions.length !== positionIds.length) { res.status(400).json({ message: "Một hoặc nhiều vị trí công tác không còn hoạt động." }); return; }
    const code = makeTeacherCode();
    user = await TeacherUser.create({ name, email, phoneNumber, address, identity, dob: new Date(`${body.dob}T00:00:00.000Z`), role: "TEACHER" });
    const teacher = await Teacher.create({ userId: user._id, code, startDate: new Date(`${startDate}T00:00:00.000Z`), isActive: true, degrees, teacherPositionsIds: positionIds });
    res.status(201).json({ data: { id: String(teacher._id), code, name, email, phoneNumber, address, identity, dob: body.dob, isActive: true, startDate, endDate: null, positions: selectedPositions.map((position: any) => ({ id: String(position._id), name: position.name, code: position.code })), degrees } });
  } catch (error) {
    if (user?._id) await TeacherUser.deleteOne({ _id: user._id }).catch(() => undefined);
    sendError(res, error);
  }
});
