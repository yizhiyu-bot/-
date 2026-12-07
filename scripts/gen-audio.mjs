import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const syllablesPath = path.join(rootDir, 'src', 'data', 'syllables.json');
const audioDir = path.join(rootDir, 'public', 'audio');
const manifestPath = path.join(audioDir, 'audio-manifest.json');

fs.mkdirSync(audioDir, { recursive: true });

const syllables = JSON.parse(fs.readFileSync(syllablesPath, 'utf-8'));

async function synthesizeOne(tts, text, outFile) {
  const { audioStream } = tts.toStream(text, { rate: '-15%' });
  const chunks = [];
  for await (const chunk of audioStream) {
    chunks.push(chunk);
  }
  const buf = Buffer.concat(chunks);
  if (buf.length < 200) {
    throw new Error(`Audio too short (${buf.length} bytes) for "${text}"`);
  }
  fs.writeFileSync(outFile, buf);
}

async function main() {
  console.log(`准备生成 ${syllables.length} 个标准普通话拼音音频...`);
  const tts = new MsEdgeTTS();
  await tts.setMetadata(
    'zh-CN-XiaoxiaoNeural',
    OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
  );

  const manifest = {};
  let generated = 0;
  let skipped = 0;
  const failed = [];

  for (const item of syllables) {
    const fileName = `${item.id}.mp3`;
    const outPath = path.join(audioDir, fileName);

    if (fs.existsSync(outPath) && fs.statSync(outPath).size > 500) {
      manifest[item.id] = fileName;
      skipped++;
      continue;
    }

    let ok = false;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        await synthesizeOne(tts, item.ttsText, outPath);
        ok = true;
        break;
      } catch (err) {
        if (attempt === 3) {
          failed.push({ id: item.id, ttsText: item.ttsText, error: String(err) });
        } else {
          await new Promise((r) => setTimeout(r, 600 * attempt));
        }
      }
    }

    if (ok) {
      manifest[item.id] = fileName;
      generated++;
      if (generated % 15 === 0) {
        console.log(`进度：已生成 ${generated} / ${syllables.length - skipped}...`);
      }
    }
  }

  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');
  console.log(
    `完成！新生成 ${generated} 个，已跳过 ${skipped} 个，失败 ${failed.length} 个。`
  );
  if (failed.length > 0) {
    console.log('失败清单：', failed);
  }
}

main().catch((err) => {
  console.error('音频生成脚本出错：', err);
  process.exit(1);
});
