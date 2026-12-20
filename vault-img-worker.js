// The 7-Vault image worker: Lumi's on-device drawing model (Janus-Pro-1B, MIT code + DeepSeek model licence)
// plus an image safety check (Falconsai NSFW detector, Apache 2.0). Runs with Transformers.js on WebGPU.
// Messages in: {type:'load'} | {type:'gen', id, prompt}. Out: {type:'progress'|'ready'|'error'|'step'|'image'|'blocked', ...}
import { AutoProcessor, MultiModalityCausalLM, BaseStreamer, pipeline, RawImage, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';

env.allowLocalModels = false;
const MODEL = 'onnx-community/Janus-Pro-1B-ONNX';
const SAFETY = 'onnx-community/nsfw_image_detection-ONNX';
let ready = null, processor = null, model = null, safety = null;

const files = new Map();
function progress(p) {
  if (p.status === 'progress' && p.file) {
    files.set(p.file, { loaded: p.loaded || 0, total: p.total || 0 });
    let l = 0, t = 0; for (const f of files.values()) { l += f.loaded; t += f.total; }
    self.postMessage({ type: 'progress', pct: Math.min(99, Math.round(l / Math.max(t, 2.5e9) * 100)), mb: Math.round(l / 1e6) });
  }
}

async function load() {
  const a = await navigator.gpu?.requestAdapter();
  if (!a) throw new Error('nogpu');
  const f16 = a.features.has('shader-f16');
  processor = await AutoProcessor.from_pretrained(MODEL, { progress_callback: progress });
  model = await MultiModalityCausalLM.from_pretrained(MODEL, {
    dtype: f16
      ? { prepare_inputs_embeds: 'q4', language_model: 'q4f16', lm_head: 'fp16', gen_head: 'fp16', gen_img_embeds: 'fp16', image_decode: 'fp32' }
      : { prepare_inputs_embeds: 'fp32', language_model: 'q4', lm_head: 'fp32', gen_head: 'fp32', gen_img_embeds: 'fp32', image_decode: 'fp32' },
    device: { prepare_inputs_embeds: 'wasm', language_model: 'webgpu', lm_head: 'webgpu', gen_head: 'webgpu', gen_img_embeds: 'webgpu', image_decode: 'webgpu' },
    progress_callback: progress,
  });
  safety = await pipeline('image-classification', SAFETY, { dtype: 'q8', device: 'wasm', progress_callback: progress });
  self.postMessage({ type: 'ready' });
}

class Steps extends BaseStreamer {
  constructor(total, id) { super(); this.total = total; this.n = 0; this.id = id; }
  put(v) { this.n += v.length ?? 1; self.postMessage({ type: 'step', id: this.id, pct: Math.min(99, Math.round(this.n / this.total * 100)) }); }
  end() {}
}

async function gen(id, prompt) {
  const inputs = await processor([{ role: '<|User|>', content: prompt }], { chat_template: 'text_to_image' });
  const n = processor.num_image_tokens;
  const out = await model.generate_images({ ...inputs, min_new_tokens: n, max_new_tokens: n, do_sample: true, streamer: new Steps(n, id) });
  const blob = await out[0].toBlob();
  // safety check on the finished picture
  const img = await RawImage.fromBlob(blob);
  const res = await safety(img);
  const nsfw = (res.find(r => /nsfw/i.test(r.label)) || {}).score || 0;
  if (nsfw > 0.35) { self.postMessage({ type: 'blocked', id }); return; }
  self.postMessage({ type: 'image', id, blob });
}

let queue = Promise.resolve();
self.onmessage = (e) => {
  const m = e.data || {};
  if (m.type === 'load') {
    ready ??= load().catch(err => { ready = null; self.postMessage({ type: 'error', msg: String(err && err.message || err) }); });
  } else if (m.type === 'gen') {
    queue = queue.then(async () => {
      try { if (!ready) { ready = load(); } await ready; await gen(m.id, String(m.prompt || '').slice(0, 600)); }
      catch (err) { self.postMessage({ type: 'error', id: m.id, msg: String(err && err.message || err) }); }
    });
  }
};
