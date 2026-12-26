/* Rebuilds scan/vendor and scan/models, the scanner's outside parts, from their sources (17.0). Nothing here runs in the
   game; run it only to update the music reader.
     node tools/build-scan.mjs [work folder]
   - homr-web 0.6.4 (AGPL-3.0, github.com/jymen/homr-web): the browser port of homr 0.7.0, bundled by esbuild into
     vendor/homr.js (the page side) and vendor/homr-worker.js (the reader, with onnxruntime-web and OpenCV.js in it);
     onnxruntime-web's own .wasm/.mjs files sit next to it, where it looks for them
   - verovio 6.5.0 (LGPL-3.0): draws the music read, vendor/verovio-module.mjs and vendor/verovio.mjs, unchanged
   - pdfjs-dist 6.5.438 (Apache-2.0): opens PDFs, vendor/pdf.min.mjs and vendor/pdf.worker.min.mjs, unchanged
   - the models, unchanged, under models/<sha256>/<file> as homr-web asks, each checked against its SHA-256:
     homr's own from its onnx_checkpoints release (segmentation from oemer, MIT; the transformer from Polyphonic-TrOMR,
     Apache-2.0), RapidOCR 3.9.2's three PaddleOCR models (Apache-2.0; homr-web needs the recogniser on a page it takes
     for guitar tab), and homr-web's tab digit model (CC BY-SA 3.0) */
import { execSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import os from 'node:os';
const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..'), scan = path.join(repo, 'scan');
const W = path.resolve(process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'pp-scan-'))); fs.mkdirSync(W, { recursive: true });
const sh = c => execSync(c, { cwd: W, stdio: 'inherit' });
if (!fs.existsSync(path.join(W, 'package.json'))) sh('npm init -y');
sh('npm i --no-audit --no-fund homr-web@0.6.4 verovio@6.5.0 pdfjs-dist@6.5.438 esbuild');
const V = path.join(scan, 'vendor'), M = path.join(scan, 'models'); fs.mkdirSync(V, { recursive: true }); fs.mkdirSync(M, { recursive: true });
const X = '--bundle --format=esm --platform=browser --external:fs --external:path --external:crypto --minify --log-level=warning';
sh(`npx esbuild node_modules/homr-web/dist/worker.js ${X} --outfile="${path.join(V, 'homr-worker.js')}"`);
sh(`npx esbuild node_modules/homr-web/dist/index.js ${X} --outfile="${path.join(V, 'homr.js')}"`);
const cp = (a, b) => fs.copyFileSync(path.join(W, 'node_modules', a), path.join(V, b ?? path.basename(a)));
['ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm', 'ort-wasm-simd-threaded.jsep.mjs', 'ort-wasm-simd-threaded.jsep.wasm'].forEach(f => cp('onnxruntime-web/dist/' + f));
cp('verovio/dist/verovio-module.mjs'); cp('verovio/dist/verovio.mjs'); cp('pdfjs-dist/build/pdf.min.mjs'); cp('pdfjs-dist/build/pdf.worker.min.mjs');
fs.copyFileSync(path.join(W, 'node_modules/homr-web/LICENSE'), path.join(scan, 'LICENSE'));
const HOMR = 'https://github.com/liebharc/homr/releases/download/onnx_checkpoints/', WHL = 'https://files.pythonhosted.org/packages/55/ed/0ee9b9281986974be9d2406ae0134c8d7c91d2fc613f16ffda9701eeda6f/rapidocr-3.9.2-py3-none-any.whl';
const MODELS = [
  ['60f495496cb41473c0521d0811d8f44b9d5cff892d287974a8aebb3eaee2fa83', 'segnet_308-3296ccd40960f90ca6ab9c035cca945675d30a0f_fp16.onnx', 'zip'],
  ['6ed36640db4ef5d223098b6d5efe4eda97c66b24a2c72faab8a018c749003a8d', 'segnet_308-3296ccd40960f90ca6ab9c035cca945675d30a0f.onnx', 'zip'],
  ['9db62d5a6a13c8df2df321af3bcf72c7f81a95d4f876d4f0c202b28f8658087e', 'encoder_pytorch_model_396-f6feedb42ff90087d898b0941a55d040fa6b2903_fp16.onnx', 'zip'],
  ['4c16df852b3789f2676b0d49f0545dab0740e4005f7b472c5252add642f5d5eb', 'encoder_pytorch_model_396-f6feedb42ff90087d898b0941a55d040fa6b2903.onnx', 'zip'],
  ['3e10fd5ae52d0b86792721922fcd954c283a7ed365de7446425bdabe38f3e57d', 'decoder_pytorch_model_396-f6feedb42ff90087d898b0941a55d040fa6b2903.onnx', 'zip'],
  ['090f04abcd9d9a7498bc4ebf677e4cb9bdce1fe4197ddb7e529f1ef44e1ff94f', 'PP-OCRv6_det_small.onnx', 'whl'],
  ['e47acedf663230f8863ff1ab0e64dd2d82b838fceb5957146dab185a89d6215c', 'ch_ppocr_mobile_v2.0_cls_mobile.onnx', 'whl'],
  ['6f327246b50388f3c176ae304bd95767ea6dc0c9ae92153ef8cbe210b3c14884', 'PP-OCRv6_rec_small.onnx', 'whl'],
  ['037fac028e121b4d133e5f6bcd1099a1914e692e68ed90f7d3e1bb94d5bdcda3', 'tab-digits-037fac028e12.onnx', 'https://github.com/jymen/homr-web/releases/download/models-homr0.7.0/tab-digits-037fac028e12.onnx']];
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
for (const [h, name, from] of MODELS) {
  const out = path.join(M, h, name); if (fs.existsSync(out) && sha(out) == h) { console.log('have', name); continue; }
  fs.mkdirSync(path.dirname(out), { recursive: true }); const tmp = path.join(W, 'dl'); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp);
  if (from == 'zip') { sh(`curl -sfL -o dl/m.zip "${HOMR}${name.replace(/\.onnx$/, '.zip')}"`); sh('cd dl && unzip -oq m.zip'); }
  else if (from == 'whl') { if (!fs.existsSync(path.join(W, 'r.whl'))) sh(`curl -sfL -o r.whl "${WHL}"`); sh(`cd dl && unzip -oq ../r.whl "rapidocr/models/${name}"`); }
  else sh(`curl -sfL -o "dl/${name}" "${from}"`);
  const found = execSync(`find dl -name "${name.replace(/_fp16|_web/g, '*')}" -o -name "*.onnx"`, { cwd: W }).toString().trim().split('\n').filter(Boolean)[0];
  fs.copyFileSync(path.join(W, found), out); if (sha(out) != h) throw Error(`${name}: SHA-256 does not match`); console.log('got', name);
}
console.log('scan/vendor and scan/models are up to date');
