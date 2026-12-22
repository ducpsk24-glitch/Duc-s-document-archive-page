import {
  File,
  FileArchive,
  FileAudio,
  FileCode2,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Folder,
  Presentation,
} from 'lucide-react';

export default function FileTypeIcon({ category, size = 19 }) {
  switch (category) {
    case 'folder':
      return <Folder size={size} strokeWidth={1.8} />;
    case 'pdf':
    case 'doc':
      return <FileText size={size} strokeWidth={1.8} />;
    case 'sheet':
      return <FileSpreadsheet size={size} strokeWidth={1.8} />;
    case 'archive':
      return <FileArchive size={size} strokeWidth={1.8} />;
    case 'slide':
      return <Presentation size={size} strokeWidth={1.8} />;
    case 'image':
      return <FileImage size={size} strokeWidth={1.8} />;
    case 'code':
      return <FileCode2 size={size} strokeWidth={1.8} />;
    case 'video':
      return <FileVideo size={size} strokeWidth={1.8} />;
    case 'audio':
      return <FileAudio size={size} strokeWidth={1.8} />;
    default:
      return <File size={size} strokeWidth={1.8} />;
  }
}
