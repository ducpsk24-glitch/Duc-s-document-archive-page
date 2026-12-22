import { Download, Eye, Lock, MoreHorizontal } from 'lucide-react';
import { formatSize, formatVietnameseDate, getFileKind } from '../lib/fileMeta';
import FileTypeIcon from './FileTypeIcon';

export default function FileRow({
  file,
  striped,
  onView,
  onDownload,
  onOpenMenu,
}) {
  const kind = getFileKind(file);
  const sizeLabel = formatSize(file.size, kind.isFolder);
  const dateLabel = formatVietnameseDate(file.updatedAt || file.createdAt);

  const handleMoreClick = (event) => {
    event.stopPropagation();
    const rect = event.currentTarget.getBoundingClientRect();
    onOpenMenu(file, { x: rect.right - 256, y: rect.bottom + 8 });
  };

  const handleContextMenu = (event) => {
    event.preventDefault();
    onOpenMenu(file, { x: event.clientX, y: event.clientY });
  };

  return (
    <div
      className={`file-row${striped ? ' file-row--striped' : ''}`}
      role="row"
      onContextMenu={handleContextMenu}
    >
      <div className="file-col-name" role="cell">
        <div
          className="file-icon-box"
          style={{
            backgroundColor: kind.iconBg,
            borderColor: kind.iconBorder,
            color: kind.color,
          }}
          aria-hidden="true"
        >
          <FileTypeIcon category={kind.category} size={19} />
        </div>

        <div className="file-info">
          <div className="file-name-line">
            <span className="file-name" title={file.name}>
              {file.name}
            </span>
            {file.isProtected && (
              <span
                className="file-lock-pill"
                title="Tệp được bảo vệ bằng mật khẩu"
                aria-label="Đã khóa mật khẩu"
              >
                <Lock size={11} strokeWidth={2.2} />
                <span>Khóa</span>
              </span>
            )}
          </div>
          <span className="file-meta-sub">{sizeLabel}</span>
        </div>
      </div>

      <div className="file-col-type" role="cell">
        <span
          className="file-type-badge"
          style={{
            backgroundColor: kind.badgeBg,
            borderColor: kind.badgeBorder,
            color: kind.color,
          }}
        >
          {kind.label}
        </span>
      </div>

      <div className="file-col-date" role="cell">
        <span>{dateLabel}</span>
      </div>

      <div className="file-col-actions" role="cell">
        <button
          type="button"
          className="btn-action btn-action--view"
          onClick={() => onView(file)}
          aria-label={`Xem ${file.name}`}
        >
          <Eye size={15} strokeWidth={1.85} />
          <span>Xem</span>
        </button>

        <button
          type="button"
          className="btn-action btn-action--download"
          onClick={() => onDownload(file)}
          aria-label={`Tải xuống ${file.name}`}
        >
          <Download size={15} strokeWidth={1.85} />
          <span>Tải xuống</span>
        </button>

        <button
          type="button"
          className="btn-action btn-action--more"
          onClick={handleMoreClick}
          aria-label={`Thêm thao tác cho ${file.name}`}
          aria-haspopup="menu"
        >
          <MoreHorizontal size={16} strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}
