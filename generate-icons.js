const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

function generateIcon(size) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const s = size;

  // 圆角矩形背景
  const r = s * 0.18;
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(s - r, 0);
  ctx.quadraticCurveTo(s, 0, s, r);
  ctx.lineTo(s, s - r);
  ctx.quadraticCurveTo(s, s, s - r, s);
  ctx.lineTo(r, s);
  ctx.quadraticCurveTo(0, s, 0, s - r);
  ctx.lineTo(0, r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.closePath();

  // 渐变背景
  const bgGrad = ctx.createLinearGradient(0, 0, s, s);
  bgGrad.addColorStop(0, '#0D9373');
  bgGrad.addColorStop(0.5, '#10B981');
  bgGrad.addColorStop(1, '#059669');
  ctx.fillStyle = bgGrad;
  ctx.fill();

  // 内部微光：左上角高光
  const highlight = ctx.createRadialGradient(s * 0.25, s * 0.2, 0, s * 0.25, s * 0.2, s * 0.6);
  highlight.addColorStop(0, 'rgba(255,255,255,0.18)');
  highlight.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = highlight;
  ctx.fill();

  // 装饰弧线（转换箭头意象）
  if (size >= 48) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = s * 0.03;
    ctx.lineCap = 'round';

    // 上方弧线
    ctx.beginPath();
    ctx.arc(s * 0.5, s * 0.15, s * 0.22, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();

    // 上方箭头
    const ax1 = s * 0.5 + s * 0.22 * Math.cos(Math.PI * 0.85);
    const ay1 = s * 0.15 + s * 0.22 * Math.sin(Math.PI * 0.85);
    ctx.beginPath();
    ctx.moveTo(ax1 + s * 0.05, ay1 - s * 0.04);
    ctx.lineTo(ax1, ay1);
    ctx.lineTo(ax1 + s * 0.06, ay1 + s * 0.02);
    ctx.stroke();

    // 下方弧线
    ctx.beginPath();
    ctx.arc(s * 0.5, s * 0.85, s * 0.22, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // 下方箭头
    const ax2 = s * 0.5 + s * 0.22 * Math.cos(Math.PI * 1.85);
    const ay2 = s * 0.85 + s * 0.22 * Math.sin(Math.PI * 1.85);
    ctx.beginPath();
    ctx.moveTo(ax2 - s * 0.05, ay2 + s * 0.04);
    ctx.lineTo(ax2, ay2);
    ctx.lineTo(ax2 - s * 0.06, ay2 - s * 0.02);
    ctx.stroke();

    ctx.restore();
  }

  // 文字
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (size >= 48) {
    // "繁" 上半部分（较小，偏淡）
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.font = `bold ${Math.round(s * 0.22)}px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`;
    ctx.fillText('繁', s * 0.5, s * 0.28);
    ctx.restore();

    // 中间箭头 ↓
    ctx.save();
    ctx.globalAlpha = 0.8;
    ctx.font = `${Math.round(s * 0.14)}px "PingFang SC", sans-serif`;
    ctx.fillText('↓', s * 0.5, s * 0.48);
    ctx.restore();

    // "简" 下半部分（大、醒目）
    ctx.font = `bold ${Math.round(s * 0.30)}px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`;
    ctx.fillText('简', s * 0.5, s * 0.73);
  } else {
    // 小尺寸只显示 "简"
    ctx.font = `bold ${Math.round(s * 0.6)}px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`;
    ctx.fillText('简', s * 0.5, s * 0.52);
  }

  return canvas;
}

const sizes = [16, 48, 128];
const outDir = path.join(__dirname, 'icons');

for (const size of sizes) {
  const canvas = generateIcon(size);
  const buffer = canvas.toBuffer('image/png');
  const outPath = path.join(outDir, `icon${size}.png`);
  fs.writeFileSync(outPath, buffer);
  console.log(`Generated icon${size}.png (${buffer.length} bytes)`);
}

console.log('Done!');
