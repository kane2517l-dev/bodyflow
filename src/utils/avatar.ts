export const USER_AVATAR_STORAGE_KEY = 'bodyflow_user_avatar';
export const USER_PHOTO_STORAGE_KEY = 'bodyflow_user_photo';
export const USER_NAME_STORAGE_KEY = 'bodyflow_user_name';

export type AvatarStyle = 'character' | 'initials' | 'emblem';
export type AvatarPattern = 'rings' | 'waves' | 'dots';
export type AvatarEmblem = 'lotus' | 'bolt' | 'sun' | 'mountain' | 'wave' | 'spark';
export type AvatarCharacterVariant = 0 | 1 | 2 | 3;

export interface AvatarPalette {
  id: string;
  label: string;
  from: string;
  to: string;
  accent: string;
}

export const AVATAR_PALETTES: readonly AvatarPalette[] = [
  {
    id: 'sunset',
    label: 'Оранжевый',
    from: '#FB923C',
    to: '#EA580C',
    accent: '#FFEDD5',
  },
  {
    id: 'emerald',
    label: 'Изумруд',
    from: '#34D399',
    to: '#059669',
    accent: '#D1FAE5',
  },
  {
    id: 'cobalt',
    label: 'Кобальт',
    from: '#60A5FA',
    to: '#2563EB',
    accent: '#DBEAFE',
  },
  {
    id: 'violet',
    label: 'Фиолет',
    from: '#A78BFA',
    to: '#7C3AED',
    accent: '#EDE9FE',
  },
  {
    id: 'rose',
    label: 'Коралл',
    from: '#FB7185',
    to: '#E11D48',
    accent: '#FFE4E6',
  },
  {
    id: 'slate',
    label: 'Графит',
    from: '#475569',
    to: '#0F172A',
    accent: '#E2E8F0',
  },
] as const;

export const AVATAR_EMBLEMS: { id: AvatarEmblem; label: string }[] = [
  { id: 'lotus', label: 'Баланс' },
  { id: 'bolt', label: 'Энергия' },
  { id: 'sun', label: 'Утро' },
  { id: 'mountain', label: 'Сила' },
  { id: 'wave', label: 'Поток' },
  { id: 'spark', label: 'Тонус' },
];

export const AVATAR_PATTERNS: { id: AvatarPattern; label: string }[] = [
  { id: 'rings', label: 'Кольца' },
  { id: 'waves', label: 'Волны' },
  { id: 'dots', label: 'Точки' },
];

export interface GeneratedAvatarConfig {
  style: AvatarStyle;
  paletteId: string;
  pattern: AvatarPattern;
  initials: string;
  emblem: AvatarEmblem;
  characterVariant: AvatarCharacterVariant;
}

export function loadUserPhoto(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw =
      window.localStorage.getItem(USER_PHOTO_STORAGE_KEY) ??
      window.localStorage.getItem(USER_AVATAR_STORAGE_KEY);
    if (!raw || !raw.startsWith('data:image/')) return null;
    return raw;
  } catch {
    return null;
  }
}

export function saveUserPhoto(dataUrl: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!dataUrl) {
      window.localStorage.removeItem(USER_PHOTO_STORAGE_KEY);
      window.localStorage.removeItem(USER_AVATAR_STORAGE_KEY);
    } else {
      window.localStorage.setItem(USER_PHOTO_STORAGE_KEY, dataUrl);
    }
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function loadUserName(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(USER_NAME_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveUserName(name: string): void {
  if (typeof window === 'undefined') return;
  try {
    if (!name.trim()) {
      window.localStorage.removeItem(USER_NAME_STORAGE_KEY);
    } else {
      window.localStorage.setItem(USER_NAME_STORAGE_KEY, name);
    }
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function getUserInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .map((part) => part.replace(/[^\p{L}\p{N}]/gu, ''))
    .filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return parts[0][0].toUpperCase();
}

export function loadUserAvatar(): string | null {
  return loadUserPhoto();
}

export function saveUserAvatar(dataUrl: string | null): void {
  saveUserPhoto(dataUrl);
}

export function createRandomAvatarConfig(
  current?: GeneratedAvatarConfig
): GeneratedAvatarConfig {
  const styles: AvatarStyle[] = ['character', 'emblem', 'initials'];
  const patterns: AvatarPattern[] = ['rings', 'waves', 'dots'];
  const variants: AvatarCharacterVariant[] = [0, 1, 2, 3];

  const palettePool = current
    ? AVATAR_PALETTES.filter((p) => p.id !== current.paletteId)
    : AVATAR_PALETTES;
  const palette = palettePool[Math.floor(Math.random() * palettePool.length)];
  const style =
    current && current.style === 'initials' && current.initials.trim().length > 0
      ? 'initials'
      : styles[Math.floor(Math.random() * 2)]; // bias randomizer toward visual character/emblem unless initials typed
  const pattern = patterns[Math.floor(Math.random() * patterns.length)];
  const emblem =
    AVATAR_EMBLEMS[Math.floor(Math.random() * AVATAR_EMBLEMS.length)].id;
  const variantPool = current
    ? variants.filter((v) => v !== current.characterVariant)
    : variants;
  const characterVariant =
    variantPool[Math.floor(Math.random() * variantPool.length)];

  return {
    style,
    paletteId: palette.id,
    pattern,
    initials: current?.initials || 'BF',
    emblem,
    characterVariant,
  };
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function sanitizeInitials(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/[^\p{L}\p{N}]/gu, '')
    .toUpperCase()
    .slice(0, 2);
  return cleaned || 'BF';
}

function renderPatternSvg(pattern: AvatarPattern, accent: string): string {
  if (pattern === 'rings') {
    return `
      <circle cx="204" cy="52" r="76" fill="none" stroke="${accent}" stroke-opacity="0.22" stroke-width="16" />
      <circle cx="44" cy="216" r="64" fill="none" stroke="${accent}" stroke-opacity="0.16" stroke-width="14" />
    `;
  }
  if (pattern === 'waves') {
    return `
      <path d="M -20 184 Q 56 144 128 184 T 276 184" fill="none" stroke="${accent}" stroke-opacity="0.22" stroke-width="18" stroke-linecap="round" />
      <path d="M -20 220 Q 56 180 128 220 T 276 220" fill="none" stroke="${accent}" stroke-opacity="0.14" stroke-width="14" stroke-linecap="round" />
      <path d="M -20 52 Q 56 22 128 52 T 276 52" fill="none" stroke="${accent}" stroke-opacity="0.14" stroke-width="12" stroke-linecap="round" />
    `;
  }
  return `
    <circle cx="48" cy="54" r="9" fill="${accent}" fill-opacity="0.22" />
    <circle cx="88" cy="38" r="5" fill="${accent}" fill-opacity="0.18" />
    <circle cx="206" cy="64" r="11" fill="${accent}" fill-opacity="0.22" />
    <circle cx="218" cy="196" r="14" fill="${accent}" fill-opacity="0.18" />
    <circle cx="46" cy="198" r="12" fill="${accent}" fill-opacity="0.20" />
    <circle cx="182" cy="222" r="6" fill="${accent}" fill-opacity="0.18" />
  `;
}

function renderCharacterSvg(
  variant: AvatarCharacterVariant,
  accent: string
): string {
  // Minimalist geometric wellness portrait silhouettes
  const baseBody = `
    <path d="M 60 256 C 64 204 92 184 128 184 C 164 184 192 204 196 256 Z" fill="#FFFFFF" fill-opacity="0.94" />
    <circle cx="128" cy="118" r="50" fill="#FFFFFF" fill-opacity="0.96" />
  `;

  if (variant === 0) {
    // Calm smile with athletic headband
    return `
      ${baseBody}
      <path d="M 80 102 Q 128 84 176 102 L 176 112 Q 128 96 80 112 Z" fill="${accent}" />
      <circle cx="111" cy="124" r="4.5" fill="#0F172A" />
      <circle cx="145" cy="124" r="4.5" fill="#0F172A" />
      <path d="M 114 140 Q 128 152 142 140" fill="none" stroke="#0F172A" stroke-width="5" stroke-linecap="round" />
    `;
  }

  if (variant === 1) {
    // Serene zen closed smiling eyes + aura arc
    return `
      <circle cx="128" cy="118" r="66" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="5" stroke-dasharray="10 10" />
      ${baseBody}
      <path d="M 103 122 Q 111 114 119 122" fill="none" stroke="#0F172A" stroke-width="4.5" stroke-linecap="round" />
      <path d="M 137 122 Q 145 114 153 122" fill="none" stroke="#0F172A" stroke-width="4.5" stroke-linecap="round" />
      <path d="M 117 139 Q 128 148 139 139" fill="none" stroke="#0F172A" stroke-width="4.5" stroke-linecap="round" />
    `;
  }

  if (variant === 2) {
    // Playful wink + rosy cheeks
    return `
      ${baseBody}
      <circle cx="99" cy="134" r="7" fill="#FB7185" fill-opacity="0.35" />
      <circle cx="157" cy="134" r="7" fill="#FB7185" fill-opacity="0.35" />
      <circle cx="111" cy="120" r="4.8" fill="#0F172A" />
      <path d="M 138 120 Q 146 113 154 120" fill="none" stroke="#0F172A" stroke-width="4.5" stroke-linecap="round" />
      <path d="M 114 138 Q 128 151 142 138" fill="none" stroke="#0F172A" stroke-width="4.8" stroke-linecap="round" />
    `;
  }

  // Variant 3: Minimalist mindful pose with raised arms arc
  return `
    <circle cx="128" cy="86" r="26" fill="#FFFFFF" fill-opacity="0.96" />
    <path d="M 74 138 Q 128 112 182 138" fill="none" stroke="#FFFFFF" stroke-width="18" stroke-linecap="round" />
    <path d="M 128 124 L 128 188" stroke="#FFFFFF" stroke-width="24" stroke-linecap="round" />
    <path d="M 88 232 Q 128 188 168 232" fill="none" stroke="${accent}" stroke-width="18" stroke-linecap="round" />
  `;
}

function renderEmblemSvg(emblem: AvatarEmblem, accent: string): string {
  switch (emblem) {
    case 'lotus':
      return `
        <path d="M 128 62 C 154 96 154 140 128 176 C 102 140 102 96 128 62 Z" fill="#FFFFFF" fill-opacity="0.96" />
        <path d="M 124 172 C 88 164 68 134 72 98 C 98 112 114 138 124 172 Z" fill="${accent}" fill-opacity="0.92" />
        <path d="M 132 172 C 168 164 188 134 184 98 C 158 112 142 138 132 172 Z" fill="${accent}" fill-opacity="0.92" />
        <rect x="86" y="186" width="84" height="10" rx="5" fill="#FFFFFF" fill-opacity="0.88" />
      `;
    case 'bolt':
      return `
        <path d="M 142 54 L 84 136 L 126 136 L 114 202 L 174 118 L 132 118 Z" fill="#FFFFFF" fill-opacity="0.96" stroke="${accent}" stroke-width="4" stroke-linejoin="round" />
      `;
    case 'sun':
      return `
        <circle cx="128" cy="128" r="38" fill="#FFFFFF" fill-opacity="0.96" />
        <g stroke="${accent}" stroke-width="10" stroke-linecap="round">
          <line x1="128" y1="54" x2="128" y2="72" />
          <line x1="128" y1="184" x2="128" y2="202" />
          <line x1="54" y1="128" x2="72" y2="128" />
          <line x1="184" y1="128" x2="202" y2="128" />
          <line x1="76" y1="76" x2="89" y2="89" />
          <line x1="167" y1="167" x2="180" y2="180" />
          <line x1="180" y1="76" x2="167" y2="89" />
          <line x1="89" y1="167" x2="76" y2="180" />
        </g>
      `;
    case 'mountain':
      return `
        <path d="M 48 186 L 112 84 L 154 148 L 174 118 L 210 186 Z" fill="#FFFFFF" fill-opacity="0.95" stroke-linejoin="round" />
        <path d="M 112 84 L 94 114 L 112 106 L 128 116 Z" fill="${accent}" />
      `;
    case 'wave':
      return `
        <path d="M 48 122 C 74 86 106 86 128 122 C 150 158 182 158 208 122" fill="none" stroke="#FFFFFF" stroke-width="18" stroke-linecap="round" />
        <path d="M 56 164 C 82 134 110 134 128 164 C 146 194 174 194 200 164" fill="none" stroke="${accent}" stroke-width="14" stroke-linecap="round" />
      `;
    case 'spark':
      return `
        <path d="M 128 52 C 134 102 154 122 204 128 C 154 134 134 154 128 204 C 122 154 102 134 52 128 C 102 122 122 102 128 52 Z" fill="#FFFFFF" fill-opacity="0.96" />
        <circle cx="178" cy="78" r="10" fill="${accent}" />
      `;
  }
}

export function renderAvatarSvgDataUrl(config: GeneratedAvatarConfig): string {
  const palette =
    AVATAR_PALETTES.find((p) => p.id === config.paletteId) ?? AVATAR_PALETTES[0];

  let foreground = '';
  if (config.style === 'initials') {
    const safeInitials = escapeXml(sanitizeInitials(config.initials));
    foreground = `
      <text x="128" y="132" text-anchor="middle" dominant-baseline="central"
        font-family="Manrope, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
        font-size="${safeInitials.length === 1 ? 108 : 92}"
        font-weight="800"
        letter-spacing="-2"
        fill="#FFFFFF">${safeInitials}</text>
    `;
  } else if (config.style === 'emblem') {
    foreground = renderEmblemSvg(config.emblem, palette.accent);
  } else {
    foreground = renderCharacterSvg(config.characterVariant, palette.accent);
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${palette.from}" />
        <stop offset="100%" stop-color="${palette.to}" />
      </linearGradient>
    </defs>
    <rect width="256" height="256" fill="url(#bg)" />
    ${renderPatternSvg(config.pattern, palette.accent)}
    ${foreground}
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function processUploadedAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Выберите файл изображения (JPG, PNG, WebP).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Не удалось прочитать файл.'));
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Не удалось загрузить изображение.'));
        return;
      }

      const img = new Image();
      img.onerror = () =>
        reject(new Error('Файл повреждён или формат не поддерживается.'));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }

        // Center-crop square
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        try {
          const compressed = canvas.toDataURL('image/jpeg', 0.86);
          resolve(compressed);
        } catch {
          resolve(result);
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}
