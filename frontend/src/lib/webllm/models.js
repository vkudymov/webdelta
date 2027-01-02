/** Pinned WebLLM package: @mlc-ai/web-llm@0.2.89 */

export const WEBLLM_PACKAGE = "@mlc-ai/web-llm@0.2.89";

export const WEBLLM_MODELS = [
  {
    key: "qwen3-0.6b",
    label: "Qwen3 0.6B — проверка этапа 0",
    downloadHint: "~0.5–1 ГБ",
    vramMbF16: 1600,
    idF16: "Qwen3-0.6B-q4f16_1-MLC",
    idF32: "Qwen3-0.6B-q4f32_1-MLC",
  },
  {
    key: "qwen3-1.7b",
    label: "Qwen3 1.7B",
    downloadHint: "~1 ГБ",
    vramMbF16: 2635,
    idF16: "Qwen3-1.7B-q4f16_1-MLC",
    idF32: "Qwen3-1.7B-q4f32_1-MLC",
  },
  {
    key: "qwen3-4b",
    label: "Qwen3 4B — кандидат для сверки",
    downloadHint: "~2.3 ГБ",
    vramMbF16: 3432,
    idF16: "Qwen3-4B-q4f16_1-MLC",
    idF32: "Qwen3-4B-q4f32_1-MLC",
  },
];

export function resolveModelId(model, shaderF16) {
  return shaderF16 ? model.idF16 : model.idF32;
}

export const JSON_SCHEMA = {
  type: "object",
  properties: {
    pairs: {
      type: "array",
      items: {
        type: "object",
        properties: {
          leftId: { type: "string" },
          rightId: { type: "string" },
          relation: { type: "string", enum: ["same", "changed", "left_only", "right_only"] },
          note: { type: "string" },
        },
        required: ["leftId", "rightId", "relation", "note"],
      },
    },
  },
  required: ["pairs"],
};

export const JSON_SYSTEM = `Ты сравниваешь два фрагмента одного документа.
Верни только JSON по схеме:
{"pairs":[{"leftId":"L1","rightId":"R1","relation":"same|changed|left_only|right_only","note":"короткая фраза"}]}
relation=changed если изменились срок, сумма, обязанность или факт.`;

export const JSON_USER = `LEFT
L1: Срок оплаты — 10 календарных дней с даты счёта.

RIGHT
R1: Срок оплаты — 15 календарных дней с даты счёта.`;

export function validateFilediffJson(raw) {
  const text = String(raw || "").trim();
  let payload;
  try {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    payload = JSON.parse(start >= 0 && end > start ? text.slice(start, end + 1) : text);
  } catch (err) {
    return { ok: false, reason: `JSON не разбирается: ${err.message}`, payload: null };
  }
  const pairs = payload?.pairs;
  if (!Array.isArray(pairs) || pairs.length === 0) {
    return { ok: false, reason: "Нет массива pairs", payload };
  }
  const allowed = new Set(["same", "changed", "left_only", "right_only"]);
  for (const pair of pairs) {
    if (!allowed.has(String(pair?.relation || ""))) {
      return { ok: false, reason: `Недопустимый relation: ${pair?.relation}`, payload };
    }
  }
  return { ok: true, reason: "JSON валиден, schema pairs/relation соблюдена", payload };
}
