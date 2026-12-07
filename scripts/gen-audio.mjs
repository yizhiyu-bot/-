import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const syllablesPath = path.join(rootDir, 'src', 'data', 'syllables.json');
const voiceLinesPath = path.join(rootDir, 'src', 'data', 'voiceLines.json');
const audioDir = path.join(rootDir, 'public', 'audio');
const linesDir = path.join(audioDir, 'lines');
const manifestPath = path.join(audioDir, 'audio-manifest.json');

const force = process.argv.includes('--force');

fs.mkdirSync(audioDir, { recursive: true });
fs.mkdirSync(linesDir, { recursive: true });

const syllables = JSON.parse(fs.readFileSync(syllablesPath, 'utf-8'));
const voiceLines = JSON.parse(fs.readFileSync(voiceLinesPath, 'utf-8'));

async function synthesizeOne(tts, text, outFile, rate = '+0%') {
  const { audioStream } = tts.toStream(text, { rate });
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

async function generateBatch(items, voiceName, outDir, getText, label) {
  console.log(`\n开始生成 [${label}]：共 ${items.length} 条，音色 ${voiceName}（96kbps 高清原速）...`);
  const tts = new MsEdgeTTS();
  await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);

  let generated = 0;
  let skipped = 0;
  const failed = [];

  for (const item of items) {
    const fileName = `${item.id}.mp3`;
    const outPath = path.join(outDir, fileName);

    if (!force && fs.existsSync(outPath) && fs.statSync(outPath).size > 500) {
      skipped++;
      continue;
    }

    let ok = false;
    const text = getText(item);
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        await synthesizeOne(tts, text, outPath, '+0%');
        ok = true;
        break;
      } catch (err) {
        if (attempt === 3) {
          failed.push({ id: item.id, text, error: String(err) });
        } else {
          await new Promise((r) => setTimeout(r, 600 * attempt));
        }
      }
    }

    if (ok) {
      generated++;
      if (generated % 20 === 0) {
        console.log(`  [${label}] 进度：已生成 ${generated} / ${items.length - skipped}...`);
      }
    }
  }

  console.log(`[${label}] 完成！新生成 ${generated} 个，跳过 ${skipped} 个，失败 ${failed.length} 个。`);
  if (failed.length > 0) {
    console.log('失败清单：', failed);
    process.exitCode = 1;
  }
}

async function main() {
  // 1. 标准拼音单音：播音级清晰女声 XiaoxiaoNeural，96kbps 原速（取消 -15% 失真降速）
  await generateBatch(
    syllables,
    'zh-CN-XiaoxiaoNeural',
    audioDir,
    (item) => item.ttsText,
    '标准拼音单音'
  );

  // 2. 精灵说话 / 口诀 / 引导语：活泼温柔小姐姐 XiaoyiNeural，96kbps 原速
  await generateBatch(
    voiceLines,
    'zh-CN-XiaoyiNeural',
    linesDir,
    (item) => item.text,
    '精灵与口诀配音'
  );

  const manifest = {
    syllables: Object.fromEntries(syllables.map((s) => [s.id, `${s.id}.mp3`])),
    lines: Object.fromEntries(voiceLines.map((l) => [l.id, `lines/${l.id}.mp3`])),
  };
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');
  console.log('\n全部高清双音色离线音频生成完成！');
}

main().catch((err) => {
  console.error('音频生成脚本出错：', err);
  process.exit(1);
});
