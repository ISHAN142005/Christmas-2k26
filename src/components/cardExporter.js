/**
 * High-Resolution Keepsake Card & Letter PNG Exporter (Pure Canvas 2D, zero dependencies).
 * Produces crisp, luxury print-ready images for:
 * 1. Bespoke Emerald & Gold Christmas Greeting Card
 * 2. "Dear Santa..." Cream Parchment & Wax-Seal Letter
 * 3. "Your Little Christmas Moment" Memory Card
 */

function wrapCanvasText(ctx, text, x, startY, maxWidth, lineHeight, maxLines = 8) {
  const paragraphs = String(text || '').split('\n');
  let y = startY;
  let lineCount = 0;

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      y += lineHeight * 0.6;
      continue;
    }
    let line = '';
    for (let i = 0; i < words.length; i++) {
      const testLine = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(testLine).width > maxWidth && line) {
        ctx.fillText(line, x, y);
        line = words[i];
        y += lineHeight;
        lineCount += 1;
        if (lineCount >= maxLines) return y;
      } else {
        line = testLine;
      }
    }
    if (line && lineCount < maxLines) {
      ctx.fillText(line, x, y);
      y += lineHeight;
      lineCount += 1;
    }
  }
  return y;
}

function drawCornerBrackets(ctx, x, y, w, h, size, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  // TL
  ctx.moveTo(x, y + size);
  ctx.lineTo(x, y);
  ctx.lineTo(x + size, y);
  // TR
  ctx.moveTo(x + w - size, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + size);
  // BL
  ctx.moveTo(x, y + h - size);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x + size, y + h);
  // BR
  ctx.moveTo(x + w - size, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w, y + h - size);
  ctx.stroke();
}

function drawFourPointStar(ctx, cx, cy, rOuter, rInner, fill, stroke) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const r = i % 2 === 0 ? rOuter : rInner;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function triggerDownload(canvas, filename) {
  try {
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } catch {
    return false;
  }
}

export function exportGreetingCardPng({ sender, recipient, message }) {
  const W = 1200;
  const H = 1500;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Deep emerald velvet background with gold radial illumination
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0b3c2c');
  bg.addColorStop(0.55, '#062219');
  bg.addColorStop(1, '#03120e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W / 2, 180, 20, W / 2, 260, 620);
  glow.addColorStop(0, 'rgba(242, 201, 120, 0.28)');
  glow.addColorStop(1, 'rgba(242, 201, 120, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Subtle starlight speckles
  ctx.fillStyle = 'rgba(255, 232, 175, 0.45)';
  for (let i = 0; i < 65; i++) {
    const sx = ((i * 197) % (W - 140)) + 70;
    const sy = ((i * 271) % (H - 140)) + 70;
    const sr = (i % 3) * 0.9 + 1.0;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Double gold foil frame + corner brackets
  ctx.strokeStyle = 'rgba(242, 201, 120, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, W - 96, H - 96);
  ctx.strokeStyle = 'rgba(242, 201, 120, 0.26)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(72, 72, W - 144, H - 144);
  drawCornerBrackets(ctx, 88, 88, W - 176, H - 176, 36, '#f2c978');

  // Star crest
  drawFourPointStar(ctx, W / 2, 210, 38, 11, 'rgba(242, 201, 120, 0.25)', '#f2c978');

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2c978';
  ctx.font = '500 22px "Cinzel", Georgia, serif';
  ctx.fillText('CHRISTMAS 2K26  ·  BEYOND THE ORDINARY', W / 2, 305);

  ctx.fillStyle = '#fcf7ec';
  ctx.font = 'italic 500 64px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(`Dearest ${recipient || 'Friend'},`, W / 2, 460);

  ctx.fillStyle = 'rgba(252, 247, 236, 0.9)';
  ctx.font = '300 36px "Plus Jakarta Sans", Georgia, sans-serif';
  const endY = wrapCanvasText(
    ctx,
    message || 'May your Christmas 2K26 glow with starlight and timeless warmth.',
    W / 2,
    595,
    W - 280,
    58,
    9
  );

  const ruleY = Math.max(endY + 75, 1080);
  const gradRule = ctx.createLinearGradient(W / 2 - 140, 0, W / 2 + 140, 0);
  gradRule.addColorStop(0, 'transparent');
  gradRule.addColorStop(0.5, '#f2c978');
  gradRule.addColorStop(1, 'transparent');
  ctx.strokeStyle = gradRule;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 140, ruleY);
  ctx.lineTo(W / 2 + 140, ruleY);
  ctx.stroke();

  ctx.fillStyle = '#ffe5a8';
  ctx.font = '500 46px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(`With love, ${sender || 'Someone Special'}`, W / 2, ruleY + 95);

  ctx.fillStyle = 'rgba(242, 201, 120, 0.65)';
  ctx.font = '500 18px "Cinzel", Georgia, serif';
  ctx.fillText('THE MAGICAL CHRISTMAS UNIVERSE', W / 2, H - 115);

  return triggerDownload(canvas, `Christmas-2K26-Greeting-${(recipient || 'Card').replace(/\W+/g, '-')}.png`);
}

export function exportDearSantaLetterPng({ name, wish, message, location }) {
  const W = 1200;
  const H = 1600;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Warm luxury cream parchment stationery
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#fbf5e8');
  bg.addColorStop(0.5, '#f5ebd6');
  bg.addColorStop(1, '#ede0c4');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle champagne gold vignette & double frame
  ctx.strokeStyle = '#c99b44';
  ctx.lineWidth = 4;
  ctx.strokeRect(52, 52, W - 104, H - 104);
  ctx.strokeStyle = 'rgba(181, 134, 49, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(72, 72, W - 144, H - 144);
  drawCornerBrackets(ctx, 92, 92, W - 184, H - 184, 34, '#b88832');

  // Delicate snowflake corner ornaments
  ctx.fillStyle = 'rgba(184, 136, 50, 0.38)';
  ctx.font = '32px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('❄', 148, 165);
  ctx.fillText('❄', W - 148, 165);
  ctx.fillText('❄', 148, H - 135);
  ctx.fillText('❄', W - 148, H - 135);

  // North Pole Postage Header
  drawFourPointStar(ctx, W / 2, 185, 28, 8, 'rgba(184, 136, 50, 0.25)', '#a67624');
  ctx.fillStyle = '#8f6218';
  ctx.font = '600 22px "Cinzel", Georgia, serif';
  ctx.fillText('NORTH POLE  ·  CHRISTMAS 2K26', W / 2, 265);

  // Salutation
  ctx.textAlign = 'left';
  ctx.fillStyle = '#241811';
  ctx.font = 'italic 600 66px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Dear Santa,', 140, 395);

  // Highlighted Christmas Wish box
  ctx.fillStyle = 'rgba(184, 136, 50, 0.1)';
  ctx.strokeStyle = 'rgba(184, 136, 50, 0.45)';
  ctx.lineWidth = 2;
  ctx.fillRect(140, 445, W - 280, 170);
  ctx.strokeRect(140, 445, W - 280, 170);

  ctx.fillStyle = '#8f6218';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('MY CHRISTMAS WISH', 175, 492);

  ctx.fillStyle = '#1b3d2e';
  ctx.font = 'italic 600 38px "Cormorant Garamond", Georgia, serif';
  wrapCanvasText(ctx, wish || 'Peace, wonder, and a joyful winter.', 175, 550, W - 350, 46, 2);

  // Main letter body
  ctx.fillStyle = '#2e221b';
  ctx.font = '400 34px "Cormorant Garamond", Georgia, serif';
  const afterBodyY = wrapCanvasText(
    ctx,
    message || 'Thank you for bringing warmth and magic to this winter season.',
    140,
    700,
    W - 280,
    54,
    9
  );

  // Signature
  const sigY = Math.max(afterBodyY + 75, 1185);
  ctx.fillStyle = '#6b4a18';
  ctx.font = 'italic 500 34px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('With Christmas wonder,', 140, sigY);

  ctx.fillStyle = '#1d1510';
  ctx.font = '600 52px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(name || 'A Dreamer', 140, sigY + 66);

  if (location) {
    ctx.fillStyle = '#7d5f32';
    ctx.font = '400 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`From ${location}`, 140, sigY + 112);
  }

  // Crimson & Gold Wax Seal bottom right
  const sx = W - 235;
  const sy = sigY + 45;
  ctx.beginPath();
  ctx.arc(sx, sy, 68, 0, Math.PI * 2);
  const sealGrad = ctx.createRadialGradient(sx - 18, sy - 18, 8, sx, sy, 68);
  sealGrad.addColorStop(0, '#cc1d34');
  sealGrad.addColorStop(1, '#750c1a');
  ctx.fillStyle = sealGrad;
  ctx.fill();
  ctx.strokeStyle = '#d9a446';
  ctx.lineWidth = 4;
  ctx.stroke();
  drawFourPointStar(ctx, sx, sy, 28, 9, '#f5d285', '#ffe8b0');

  return triggerDownload(canvas, `Dear-Santa-2K26-${(name || 'Letter').replace(/\W+/g, '-')}.png`);
}

export function exportMemoryCardPng({ name, memory, message }) {
  const W = 1200;
  const H = 1500;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Midnight alpine emerald gradient
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#041226');
  bg.addColorStop(0.55, '#072722');
  bg.addColorStop(1, '#041612');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle aurora band at top
  const aur = ctx.createRadialGradient(W * 0.5, 190, 30, W * 0.5, 220, 560);
  aur.addColorStop(0, 'rgba(25, 230, 168, 0.25)');
  aur.addColorStop(0.55, 'rgba(139, 223, 255, 0.12)');
  aur.addColorStop(1, 'transparent');
  ctx.fillStyle = aur;
  ctx.fillRect(0, 0, W, H);

  // Falling snow bokeh
  for (let i = 0; i < 85; i++) {
    const x = ((i * 151) % (W - 100)) + 50;
    const y = ((i * 239) % (H - 100)) + 50;
    const r = (i % 4) * 1.1 + 1.2;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(242, 201, 120, 0.45)' : 'rgba(255, 255, 255, 0.42)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sculpted evergreen silhouette banner at bottom
  ctx.fillStyle = 'rgba(3, 12, 12, 0.62)';
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 60) {
    const h = 110 + Math.sin(x * 0.025) * 35 + ((x / 60) % 2 === 0 ? 45 : 0);
    ctx.lineTo(x, H - h);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(242, 201, 120, 0.52)';
  ctx.lineWidth = 3;
  ctx.strokeRect(50, 50, W - 100, H - 100);
  drawCornerBrackets(ctx, 76, 76, W - 152, H - 152, 34, '#f2c978');

  drawFourPointStar(ctx, W / 2, 185, 32, 10, 'rgba(242, 201, 120, 0.3)', '#f2c978');

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2c978';
  ctx.font = '500 22px "Cinzel", Georgia, serif';
  ctx.fillText('YOUR LITTLE CHRISTMAS MOMENT  ·  2K26', W / 2, 275);

  ctx.fillStyle = '#fcf7ec';
  ctx.font = 'italic 500 54px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(`A Winter Keepsake by ${name || 'You'}`, W / 2, 385);

  ctx.fillStyle = '#19e6a8';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('FAVOURITE CHRISTMAS MEMORY', W / 2, 480);

  ctx.fillStyle = '#fcf7ec';
  ctx.font = 'italic 400 38px "Cormorant Garamond", Georgia, serif';
  const y1 = wrapCanvasText(
    ctx,
    `"${memory || 'Watching the first snow fall beside warm golden lights.'}"`,
    W / 2,
    545,
    W - 260,
    54,
    5
  );

  const midRuleY = Math.max(y1 + 55, 840);
  ctx.strokeStyle = 'rgba(242, 201, 120, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 120, midRuleY);
  ctx.lineTo(W / 2 + 120, midRuleY);
  ctx.stroke();

  ctx.fillStyle = '#f2c978';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('MESSAGE FOR SOMEONE SPECIAL', W / 2, midRuleY + 65);

  ctx.fillStyle = 'rgba(252, 247, 236, 0.9)';
  ctx.font = '300 32px "Plus Jakarta Sans", sans-serif';
  wrapCanvasText(
    ctx,
    message || 'Wishing you warmth, love, and a timeless Christmas.',
    W / 2,
    midRuleY + 125,
    W - 280,
    50,
    5
  );

  ctx.fillStyle = 'rgba(242, 201, 120, 0.72)';
  ctx.font = '500 18px "Cinzel", Georgia, serif';
  ctx.fillText('CHRISTMAS 2K26  ·  WHERE MAGIC COMES ALIVE', W / 2, H - 100);

  return triggerDownload(canvas, `Christmas-2K26-Moment-${(name || 'Memory').replace(/\W+/g, '-')}.png`);
}
