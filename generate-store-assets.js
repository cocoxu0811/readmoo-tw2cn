const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

const outDir = path.join(__dirname, 'store-assets');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir);

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawIconShape(ctx, cx, cy, size) {
  const s = size;
  const r = s * 0.18;
  const x = cx - s / 2;
  const y = cy - s / 2;

  drawRoundedRect(ctx, x, y, s, s, r);
  const bgGrad = ctx.createLinearGradient(x, y, x + s, y + s);
  bgGrad.addColorStop(0, '#0D9373');
  bgGrad.addColorStop(0.5, '#10B981');
  bgGrad.addColorStop(1, '#059669');
  ctx.fillStyle = bgGrad;
  ctx.fill();

  const highlight = ctx.createRadialGradient(x + s * 0.25, y + s * 0.2, 0, x + s * 0.25, y + s * 0.2, s * 0.6);
  highlight.addColorStop(0, 'rgba(255,255,255,0.18)');
  highlight.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = highlight;
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.font = `bold ${Math.round(s * 0.22)}px "PingFang SC", "Hiragino Sans GB", sans-serif`;
  ctx.fillText('繁', cx, cy - s * 0.22);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.8;
  ctx.font = `${Math.round(s * 0.14)}px sans-serif`;
  ctx.fillText('↓', cx, cy - s * 0.02);
  ctx.restore();

  ctx.font = `bold ${Math.round(s * 0.30)}px "PingFang SC", "Hiragino Sans GB", sans-serif`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('简', cx, cy + s * 0.23);
}

// --- 1. 小磁贴 440x280 (Chrome Web Store Small Promo Tile) ---
function generatePromoTile() {
  const w = 440, h = 280;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');

  // 背景渐变
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#f0fdf4');
  bg.addColorStop(1, '#d1fae5');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 图标
  drawIconShape(ctx, 130, 140, 120);

  // 文字标题
  ctx.fillStyle = '#064e3b';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 28px "PingFang SC", "Hiragino Sans GB", sans-serif';
  ctx.fillText('读墨繁转简', 210, 110);

  // 副标题
  ctx.fillStyle = '#047857';
  ctx.font = '16px "PingFang SC", "Hiragino Sans GB", sans-serif';
  ctx.fillText('Readmoo 繁体中文 → 简体中文', 210, 148);

  // 特性标签
  ctx.font = '13px "PingFang SC", sans-serif';
  ctx.fillStyle = '#065f46';
  const tags = ['一键转换', '阅读器适配', '自动识别'];
  let tx = 210;
  for (const tag of tags) {
    const tw = ctx.measureText(tag).width + 16;
    drawRoundedRect(ctx, tx, 172, tw, 26, 13);
    ctx.fillStyle = 'rgba(16,185,129,0.15)';
    ctx.fill();
    ctx.fillStyle = '#065f46';
    ctx.textAlign = 'center';
    ctx.fillText(tag, tx + tw / 2, 185);
    ctx.textAlign = 'left';
    tx += tw + 8;
  }

  return { canvas, name: 'promo-tile-440x280.png' };
}

// --- 2. 截图模板 1280x800 ---
function generateScreenshot() {
  const w = 1280, h = 800;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');

  // 背景
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#ecfdf5');
  bg.addColorStop(1, '#d1fae5');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 中心卡片
  const cardW = 900, cardH = 500;
  const cardX = (w - cardW) / 2, cardY = (h - cardH) / 2 + 30;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.08)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 10;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 16);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();

  // 卡片内左侧 - 繁体
  ctx.fillStyle = '#991b1b';
  ctx.font = 'bold 18px "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('转换前（繁体）', cardX + cardW * 0.25, cardY + 50);

  ctx.fillStyle = '#374151';
  ctx.font = '16px "PingFang SC", "Hiragino Sans GB", sans-serif';
  ctx.textAlign = 'left';
  const tradLines = [
    '「藤堂先生說得對極了。」',
    '他停下腳步回頭。',
    '她頭低著，讓人看不見表情，',
    '聲音卻很沉。',
    '「我若是您，肯定也會覺得可笑，',
    '　可惜我不是您。」',
    '「什麼意思？」他問。',
    '「您是非常優秀的人，',
    '　與生俱來擁有的一切，',
    '　更是讓人羨慕。」',
  ];
  tradLines.forEach((line, i) => {
    ctx.fillText(line, cardX + 60, cardY + 90 + i * 36);
  });

  // 中间箭头
  ctx.fillStyle = '#10B981';
  ctx.font = 'bold 48px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('→', cardX + cardW / 2, cardY + cardH / 2);

  // 卡片内右侧 - 简体
  ctx.fillStyle = '#065f46';
  ctx.font = 'bold 18px "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('转换后（简体）', cardX + cardW * 0.75, cardY + 50);

  ctx.fillStyle = '#374151';
  ctx.font = '16px "PingFang SC", "Hiragino Sans GB", sans-serif';
  ctx.textAlign = 'left';
  const simpLines = [
    '"藤堂先生说得对极了。"',
    '他停下脚步回头。',
    '她头低着，让人看不见表情，',
    '声音却很沉。',
    '"我若是您，肯定也会觉得可笑，',
    '　可惜我不是您。"',
    '"什么意思？"他问。',
    '"您是非常优秀的人，',
    '　与生俱来拥有的一切，',
    '　更是让人羡慕。"',
  ];
  simpLines.forEach((line, i) => {
    ctx.fillText(line, cardX + cardW / 2 + 60, cardY + 90 + i * 36);
  });

  // 顶部标题
  drawIconShape(ctx, w / 2 - 130, 80, 60);
  ctx.fillStyle = '#064e3b';
  ctx.font = 'bold 36px "PingFang SC", "Hiragino Sans GB", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('读墨繁转简', w / 2 - 90, 88);

  // 底部说明
  ctx.fillStyle = '#6b7280';
  ctx.font = '15px "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('自动将 Readmoo 读墨网站及阅读器中的繁体中文转换为简体中文 · 支持动态加载 · 一键开关', w / 2, h - 40);

  return { canvas, name: 'screenshot-1280x800.png' };
}

const assets = [generatePromoTile(), generateScreenshot()];
for (const { canvas, name } of assets) {
  const buffer = canvas.toBuffer('image/png');
  const outPath = path.join(outDir, name);
  fs.writeFileSync(outPath, buffer);
  console.log(`Generated ${name} (${buffer.length} bytes)`);
}

console.log(`\nAll store assets saved to ${outDir}`);
