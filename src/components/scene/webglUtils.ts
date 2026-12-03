import * as THREE from 'three';

let cachedSoftwareGl: boolean | null = null;

export function isSoftwareWebGL(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') {
    cachedSoftwareGl = false;
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = false;
    return false;
  }
}

export interface TooltipPayload {
  title: string;
  roleText: string;
  roleColor: string;
  stateText: string;
  stateColor: string;
  rows: Array<{ label: string; value: string }>;
  hint?: string;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createTooltipCanvasTexture(payload: TooltipPayload): {
  texture: THREE.CanvasTexture;
  aspect: number;
} {
  const width = 560;
  const rowCount = payload.rows.length;
  const hasHint = Boolean(payload.hint);
  const height = 132 + rowCount * 38 + (hasHint ? 42 : 0);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, width, height);

  // Dark slate frosted backdrop
  drawRoundedRect(ctx, 8, 8, width - 16, height - 16, 20);
  ctx.fillStyle = 'rgba(10, 14, 28, 0.94)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.stroke();

  // Title
  ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#F8FAFC';
  ctx.textBaseline = 'top';
  ctx.fillText(payload.title, 28, 26);

  // Role text on right
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillStyle = payload.roleColor;
  const roleMetrics = ctx.measureText(payload.roleText);
  ctx.fillText(payload.roleText, width - 28 - roleMetrics.width, 31);

  // State sub-line with small static color swatch
  ctx.fillStyle = payload.stateColor;
  ctx.beginPath();
  ctx.arc(36, 78, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '500 21px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#CBD5E1';
  ctx.fillText(payload.stateText, 54, 67);

  // Hairline divider
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(28, 108);
  ctx.lineTo(width - 28, 108);
  ctx.stroke();

  // Live metrics rows
  let y = 124;
  for (const row of payload.rows) {
    ctx.font = '500 21px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText(row.label, 28, y);

    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillStyle = '#F8FAFC';
    const valMetrics = ctx.measureText(row.value);
    ctx.fillText(row.value, width - 28 - valMetrics.width, y);
    y += 38;
  }

  // Interaction hint
  if (payload.hint) {
    ctx.font = '500 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText(payload.hint, 28, height - 44);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;

  return { texture, aspect: width / height };
}

const labelTextureCache = new Map<string, THREE.CanvasTexture>();

export function getBadgeTexture(
  text: string,
  accentColor: string = '#E2E8F0',
  bgAlpha: number = 0.78
): THREE.CanvasTexture {
  const key = `${text}|${accentColor}|${bgAlpha}`;
  const cached = labelTextureCache.get(key);
  if (cached) return cached;

  const width = 256;
  const height = 96;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, width, height);

  if (bgAlpha > 0) {
    drawRoundedRect(ctx, 14, 14, width - 28, height - 28, 22);
    ctx.fillStyle = `rgba(9, 13, 26, ${bgAlpha})`;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.stroke();
  }

  ctx.font = '700 40px "JetBrains Mono", monospace';
  ctx.fillStyle = accentColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, height / 2 + 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;

  labelTextureCache.set(key, texture);
  return texture;
}
