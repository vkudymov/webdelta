export async function probeWebGpu() {
  if (typeof navigator === "undefined" || !navigator.gpu) {
    return {
      available: false,
      reason: "navigator.gpu отсутствует. Нужен Chrome или Edge с WebGPU.",
    };
  }
  let adapter;
  try {
    adapter = await navigator.gpu.requestAdapter();
  } catch (err) {
    return { available: false, reason: `requestAdapter() ошибка: ${err.message}` };
  }
  if (!adapter) {
    return {
      available: false,
      reason: "requestAdapter() вернул null. Нет подходящего GPU или WebGPU выключен.",
    };
  }
  const info = adapter.info || {};
  return {
    available: true,
    shaderF16: adapter.features.has("shader-f16"),
    vendor: info.vendor || "",
    architecture: info.architecture || "",
    device: info.device || "",
    description: info.description || "",
    limits: {
      maxBufferSize: adapter.limits.maxBufferSize,
      maxStorageBufferBindingSize: adapter.limits.maxStorageBufferBindingSize,
      maxComputeWorkgroupStorageSize: adapter.limits.maxComputeWorkgroupStorageSize,
    },
  };
}

export function formatBytes(value) {
  if (value == null || Number.isNaN(Number(value))) return "—";
  const n = Number(value);
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)} GB`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)} MB`;
  return `${n} B`;
}
