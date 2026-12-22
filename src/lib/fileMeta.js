/* File type classification, visual badge tokens, size & date formatting */

export const OWNER_EMAIL = 'ducps125@gmail.com';

const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico', 'avif']);
const CODE_EXTS = new Set([
  'py', 'c', 'cpp', 'h', 'hpp', 'js', 'jsx', 'ts', 'tsx',
  'json', 'html', 'css', 'scss', 'sql', 'sh', 'md', 'xml', 'yaml', 'yml', 'java', 'go', 'rs',
]);
const VIDEO_EXTS = new Set(['mp4', 'mkv', 'mov', 'avi', 'webm']);
const AUDIO_EXTS = new Set(['mp3', 'wav', 'flac', 'ogg', 'm4a']);
const ARCHIVE_EXTS = new Set(['zip', 'rar', '7z', 'tar', 'gz']);
const SHEET_EXTS = new Set(['xlsx', 'xls', 'csv', 'ods']);
const DOC_EXTS = new Set(['docx', 'doc', 'rtf', 'odt']);
const SLIDE_EXTS = new Set(['pptx', 'ppt', 'odp']);

export function getFileKind(item) {
  const mime = (item?.mimeType || '').toLowerCase();
  const explicitExt = (item?.extension || '').toLowerCase().replace(/^\./, '');
  const rawType = (item?.type || '').toLowerCase();
  const name = item?.name || '';

  if (
    rawType === 'folder' ||
    explicitExt === 'folder' ||
    mime === 'application/vnd.google-apps.folder'
  ) {
    return {
      category: 'folder',
      ext: 'folder',
      label: 'Thư mục',
      isFolder: true,
      color: '#d5bbff',
      iconBg: 'rgba(213, 187, 255, 0.13)',
      iconBorder: 'rgba(213, 187, 255, 0.24)',
      badgeBg: 'rgba(213, 187, 255, 0.09)',
      badgeBorder: 'rgba(213, 187, 255, 0.2)',
    };
  }

  let ext = explicitExt;
  if (!ext && name.includes('.')) {
    ext = name.split('.').pop().trim().toLowerCase();
  }
  if (!ext && rawType && rawType !== 'file') {
    ext = rawType.replace(/^\./, '');
  }
  if (!ext) {
    if (mime.includes('pdf')) ext = 'pdf';
    else if (mime.includes('wordprocessingml') || mime.includes('msword')) ext = 'docx';
    else if (mime.includes('spreadsheetml') || mime.includes('ms-excel') || mime.includes('csv')) ext = 'xlsx';
    else if (mime.includes('presentationml') || mime.includes('ms-powerpoint')) ext = 'pptx';
    else if (mime.includes('zip') || mime.includes('compressed') || mime.includes('archive')) ext = 'zip';
    else if (mime.startsWith('image/')) ext = mime.split('/')[1].split('+')[0];
    else if (mime.startsWith('video/')) ext = mime.split('/')[1];
    else if (mime.startsWith('audio/')) ext = mime.split('/')[1];
    else if (mime.includes('plain')) ext = 'txt';
  }

  const label = ext ? ext.toUpperCase() : 'TỆP';

  if (ext === 'pdf') {
    return {
      category: 'pdf',
      ext,
      label: 'PDF',
      isFolder: false,
      color: '#ffa8b8',
      iconBg: 'rgba(255, 168, 184, 0.13)',
      iconBorder: 'rgba(255, 168, 184, 0.24)',
      badgeBg: 'rgba(255, 168, 184, 0.09)',
      badgeBorder: 'rgba(255, 168, 184, 0.2)',
    };
  }

  if (DOC_EXTS.has(ext)) {
    return {
      category: 'doc',
      ext,
      label,
      isFolder: false,
      color: '#b3c9ff',
      iconBg: 'rgba(179, 201, 255, 0.13)',
      iconBorder: 'rgba(179, 201, 255, 0.24)',
      badgeBg: 'rgba(179, 201, 255, 0.09)',
      badgeBorder: 'rgba(179, 201, 255, 0.2)',
    };
  }

  if (SHEET_EXTS.has(ext)) {
    return {
      category: 'sheet',
      ext,
      label,
      isFolder: false,
      color: '#a3e9c8',
      iconBg: 'rgba(163, 233, 200, 0.13)',
      iconBorder: 'rgba(163, 233, 200, 0.24)',
      badgeBg: 'rgba(163, 233, 200, 0.09)',
      badgeBorder: 'rgba(163, 233, 200, 0.2)',
    };
  }

  if (ARCHIVE_EXTS.has(ext)) {
    return {
      category: 'archive',
      ext,
      label,
      isFolder: false,
      color: '#ffd399',
      iconBg: 'rgba(255, 211, 153, 0.13)',
      iconBorder: 'rgba(255, 211, 153, 0.24)',
      badgeBg: 'rgba(255, 211, 153, 0.09)',
      badgeBorder: 'rgba(255, 211, 153, 0.2)',
    };
  }

  if (SLIDE_EXTS.has(ext)) {
    return {
      category: 'slide',
      ext,
      label,
      isFolder: false,
      color: '#ffbfa3',
      iconBg: 'rgba(255, 191, 163, 0.13)',
      iconBorder: 'rgba(255, 191, 163, 0.24)',
      badgeBg: 'rgba(255, 191, 163, 0.09)',
      badgeBorder: 'rgba(255, 191, 163, 0.2)',
    };
  }

  if (IMAGE_EXTS.has(ext)) {
    return {
      category: 'image',
      ext,
      label,
      isFolder: false,
      color: '#b8e8ff',
      iconBg: 'rgba(184, 232, 255, 0.12)',
      iconBorder: 'rgba(184, 232, 255, 0.22)',
      badgeBg: 'rgba(184, 232, 255, 0.08)',
      badgeBorder: 'rgba(184, 232, 255, 0.2)',
    };
  }

  if (CODE_EXTS.has(ext)) {
    return {
      category: 'code',
      ext,
      label,
      isFolder: false,
      color: '#d8c2ff',
      iconBg: 'rgba(216, 194, 255, 0.12)',
      iconBorder: 'rgba(216, 194, 255, 0.22)',
      badgeBg: 'rgba(216, 194, 255, 0.08)',
      badgeBorder: 'rgba(216, 194, 255, 0.2)',
    };
  }

  if (VIDEO_EXTS.has(ext)) {
    return {
      category: 'video',
      ext,
      label,
      isFolder: false,
      color: '#f2b8ff',
      iconBg: 'rgba(242, 184, 255, 0.12)',
      iconBorder: 'rgba(242, 184, 255, 0.22)',
      badgeBg: 'rgba(242, 184, 255, 0.08)',
      badgeBorder: 'rgba(242, 184, 255, 0.2)',
    };
  }

  if (AUDIO_EXTS.has(ext)) {
    return {
      category: 'audio',
      ext,
      label,
      isFolder: false,
      color: '#9eeaf9',
      iconBg: 'rgba(158, 234, 249, 0.12)',
      iconBorder: 'rgba(158, 234, 249, 0.22)',
      badgeBg: 'rgba(158, 234, 249, 0.08)',
      badgeBorder: 'rgba(158, 234, 249, 0.2)',
    };
  }

  return {
    category: 'default',
    ext,
    label,
    isFolder: false,
    color: '#d6d0e6',
    iconBg: 'rgba(214, 208, 230, 0.11)',
    iconBorder: 'rgba(214, 208, 230, 0.22)',
    badgeBg: 'rgba(214, 208, 230, 0.08)',
    badgeBorder: 'rgba(214, 208, 230, 0.2)',
  };
}

export function formatSize(size, isFolder = false) {
  if (size === null || size === undefined || size === '') {
    return isFolder ? 'Thư mục Google Drive' : '—';
  }
  if (typeof size === 'string') {
    const trimmed = size.trim();
    if (!trimmed) return isFolder ? 'Thư mục Google Drive' : '—';
    const numeric = Number(trimmed);
    if (Number.isNaN(numeric)) return trimmed;
    size = numeric;
  }
  if (typeof size !== 'number' || Number.isNaN(size) || size < 0) {
    return isFolder ? 'Thư mục Google Drive' : '—';
  }
  if (isFolder) {
    return `${size} mục`;
  }
  if (size < 1024) return `${size} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = size / 1024;
  let idx = 0;
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024;
    idx += 1;
  }
  const formatted = value >= 100 ? Math.round(value).toString() : value.toFixed(1).replace('.', ',');
  return `${formatted} ${units[idx]}`;
}

export function formatVietnameseDate(value) {
  if (!value) return '—';
  const str = String(value).trim();
  if (!str) return '—';
  if (/thg\s+\d+/i.test(str)) return str;

  const date = new Date(str);
  if (Number.isNaN(date.getTime())) return str;

  const day = String(date.getDate()).padStart(2, '0');
  const month = date.getMonth() + 1;
  const year = date.getFullYear();
  return `${day} thg ${month}, ${year}`;
}

export function getDisplayFileName(item) {
  const name = (item?.name || item?.id || 'Không rõ tên').trim();
  const ext = (item?.extension || '').trim().replace(/^\./, '');
  if (!ext || ext.toLowerCase() === 'folder') return name;
  const suffix = `.${ext.toLowerCase()}`;
  return name.toLowerCase().endsWith(suffix) ? name : `${name}.${ext}`;
}
