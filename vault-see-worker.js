/* Nexus 7-Vault: looks at a picture on the device (open model Florence-2, MIT licence).
   In: {type:'load'} | {type:'see', id, blob}. Out: progress / ready / seen {id, caption, text} / error. */
import { Florence2ForConditionalGeneration, AutoProcessor, AutoTokenizer, RawImage, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';
env.allowLocalModels = false;
const ID = 'onnx-community/Florence-2-base-ft';
let M = null, P = null, Tk = null, loading = null;
const post = m => self.postMessage(m);

async function load() {
  if (M) return; if (loading) return loading;
  loading = (async () => {
    const files = {}; let last = -1;
    const progress_callback = p => {
      if (p.status === 'progress' && p.file) { files[p.file] = [p.loaded || 0, p.total || 0];
        let a = 0, b = 0; for (const k in files) { a += files[k][0]; b += files[k][1]; }
        const pct = Math.min(99, Math.round(a / Math.max(b, 2.6e8) * 100)); if (pct !== last) { last = pct; post({ type: 'progress', pct }); } }
    };
    const gpu = !!(self.navigator && navigator.gpu && await navigator.gpu.requestAdapter().catch(() => null));
    const opts = gpu
      ? { dtype: { embed_tokens: 'fp16', vision_encoder: 'fp16', encoder_model: 'q4', decoder_model_merged: 'q4' }, device: 'webgpu', progress_callback }
      : { dtype: { embed_tokens: 'q8', vision_encoder: 'q8', encoder_model: 'q8', decoder_model_merged: 'q8' }, device: 'wasm', progress_callback };
    [M, P, Tk] = await Promise.all([
      Florence2ForConditionalGeneration.from_pretrained(ID, opts),
      AutoProcessor.from_pretrained(ID), AutoTokenizer.from_pretrained(ID)]);
    post({ type: 'ready', device: gpu ? 'webgpu' : 'wasm' });
  })();
  try { await loading; } catch (e) { loading = null; M = null; throw e; }
}

async function run(img, task, max) {
  const prompts = P.construct_prompts(task);
  const ti = Tk(prompts); const vi = await P(img);
  const ids = await M.generate({ ...ti, ...vi, max_new_tokens: max });
  const out = Tk.batch_decode(ids, { skip_special_tokens: false })[0];
  const r = P.post_process_generation(out, task, img.size);
  return String(r[task] || '').replace(/<\/?s>|<pad>/g, '').trim();
}

let chain = Promise.resolve();
self.onmessage = e => {
  const m = e.data || {};
  if (m.type === 'load') { load().catch(err => post({ type: 'error', msg: String(err && err.message || err) })); return; }
  if (m.type === 'see') chain = chain.then(async () => {
    try {
      await load();
      const img = await RawImage.fromBlob(m.blob);
      const caption = await run(img, '<MORE_DETAILED_CAPTION>', 120);
      const text = await run(img, '<OCR>', 256);
      post({ type: 'seen', id: m.id, caption, text });
    } catch (err) { post({ type: 'error', id: m.id, msg: String(err && err.message || err) }); }
  });
};
