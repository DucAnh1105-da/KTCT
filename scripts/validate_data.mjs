import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, "src", "data");
const reportsDir = path.join(root, "reports");
fs.mkdirSync(reportsDir, { recursive: true });

const questions = JSON.parse(fs.readFileSync(path.join(dataDir, "questions.json"), "utf8")).questions;
const theory = JSON.parse(fs.readFileSync(path.join(dataDir, "theory.json"), "utf8"));
const sources = JSON.parse(fs.readFileSync(path.join(dataDir, "sources.json"), "utf8"));

const errors = [];
const warnings = [];
if (norm(JSON.stringify(sources)).includes("diato")) errors.push("Còn nội dung địa tô trong metadata nguồn dữ liệu.");
const ids = new Set();
const sourceIds = new Set(sources.map((s) => s.id));

function norm(s) {
  return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
}

for (const q of questions) {
  if (norm(JSON.stringify(q)).includes("diato")) errors.push(`Còn nội dung địa tô trong dữ liệu câu hỏi: ${q.id}`);
  if (!q.id) errors.push(`Câu không có ID: ${q.question?.slice(0, 60)}`);
  if (ids.has(q.id)) errors.push(`ID trùng: ${q.id}`);
  ids.add(q.id);
  if (!q.question || q.question.trim().length < 5) errors.push(`Câu hỏi rỗng/quá ngắn: ${q.id}`);
  if (!q.chapter) errors.push(`Thiếu chương: ${q.id}`);
  if (!q.source?.name) errors.push(`Thiếu nguồn: ${q.id}`);
  if (!sourceIds.has(q.sourceId)) errors.push(`sourceId không tồn tại ${q.sourceId} ở ${q.id}`);
  if (q.type === "single") {
    if (!Array.isArray(q.options) || q.options.length < 2) errors.push(`Ít phương án: ${q.id} (${q.options?.length})`);
    if (q.answer !== null && (q.answer < 0 || q.answer >= q.options.length)) errors.push(`Đáp án ngoài phạm vi: ${q.id}`);
    if (q.answer === null && !q.requiresReview) warnings.push(`Đáp án null nhưng không đánh dấu cần kiểm tra: ${q.id}`);
  }
  if (q.type !== "single") errors.push(`Dạng câu hỏi không được hỗ trợ: ${q.id} (${q.type})`);
  if (q.answerStatus === "co_dap_an" && q.answer === null) {
    errors.push(`Đánh giá có đáp án nhưng answer null: ${q.id}`);
  }
}

const seen = new Map();
for (const q of questions) {
  const k = norm(q.question);
  if (seen.has(k)) warnings.push(`Nội dung trùng (không tính vào lỗi): ${q.id} ~ ${seen.get(k)}`);
  else seen.set(k, q.id);
}

for (const t of theory) {
  if (norm(JSON.stringify(t)).includes("diato")) errors.push(`Còn nội dung địa tô trong dữ liệu lý thuyết: ${t.id}`);
  if (!t.title || !t.content?.length) errors.push(`Ghi chú thiếu nội dung: ${t.id}`);
  if (t.content.join("").length < 100) warnings.push(`Ghi chú ngắn: ${t.id}`);
}

const withOptions = questions.filter((q) => q.options.length >= 2).length;
const withAnswer = questions.filter((q) => q.answer !== null).length;
const missingExplanations = questions.filter((q) => q.answer !== null && !String(q.explanation ?? "").trim()).length;
if (missingExplanations > 0) warnings.push(`${missingExplanations} câu đã có đáp án nhưng chưa có giải thích; không tự sinh giải thích khi chưa đối chiếu nguồn.`);
const byChapter = questions.reduce((acc, q) => (acc[q.chapter] = (acc[q.chapter] || 0) + 1, acc), {});
const byType = questions.reduce((acc, q) => (acc[q.type] = (acc[q.type] || 0) + 1, acc), {});

const lines = [
  "# Kết toán dữ liệu (tự động)",
  "",
  `- Tổng câu: **${questions.length}**`,
  `- Câu trắc nghiệm có phương án: **${withOptions}**`,
  `- Câu có đáp án: **${withAnswer}**`,
  `- Câu có đáp án nhưng thiếu giải thích: **${missingExplanations}**`,
  `- Cần kiểm tra: **${questions.filter((q) => q.requiresReview).length}**`,
  `- Theo chương: \`${JSON.stringify(byChapter)}\``,
  `- Theo dạng: \`${JSON.stringify(byType)}\``,
  `- Ghi chú: ${theory.length} chuyên đề; ${sources.length} nguồn`,
  "",
  "## Lỗi",
  ...(errors.length ? errors.map((e) => `- ${e}`) : ["- Không có."]),
  "",
  "## Cảnh báo",
  ...(warnings.length ? warnings.map((w) => `- ${w}`) : ["- Không có."]),
  "",
];
fs.writeFileSync(path.join(reportsDir, "question_audit.md"), lines.join("\n"), "utf8");

console.log(JSON.stringify({ total: questions.length, withOptions, withAnswer, errors: errors.length, warnings: warnings.length, byChapter, byType }, null, 2));
if (errors.length) process.exit(1);
