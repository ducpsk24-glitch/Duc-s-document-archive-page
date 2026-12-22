import { AlertCircle, FolderOpen, Mouse, RefreshCw } from 'lucide-react';
import FileRow from './FileRow';

function SkeletonRows() {
  return (
    <div className="file-skeleton-list" aria-busy="true" aria-label="Đang tải danh sách tài liệu">
      {[0, 1, 2, 3].map((idx) => (
        <div key={idx} className={`file-row file-row--skeleton${idx % 2 === 0 ? ' file-row--striped' : ''}`}>
          <div className="file-col-name">
            <div className="skeleton skeleton--icon" />
            <div className="file-info">
              <div className="skeleton skeleton--title" />
              <div className="skeleton skeleton--sub" />
            </div>
          </div>
          <div className="file-col-type">
            <div className="skeleton skeleton--badge" />
          </div>
          <div className="file-col-date">
            <div className="skeleton skeleton--date" />
          </div>
          <div className="file-col-actions">
            <div className="skeleton skeleton--btn" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function FileTable({
  files,
  loading,
  error,
  onRetry,
  onView,
  onDownload,
  onOpenMenu,
}) {
  return (
    <section className="vault-card" aria-label="Tất cả tài liệu">
      <div className="vault-card-header">
        <div className="vault-card-heading">
          <h2 className="vault-card-title">Tất cả tài liệu</h2>
          <p className="vault-card-subtitle">Tệp và thư mục trong kho của bạn</p>
        </div>

        <div className="vault-count-pill" aria-live="polite">
          {loading ? 'Đang tải...' : `${files.length} mục`}
        </div>
      </div>

      <div className="vault-table" role="table" aria-label="Danh sách tài liệu">
        <div className="vault-table-head" role="row">
          <div className="file-col-name" role="columnheader">
            TÊN TÀI LIỆU
          </div>
          <div className="file-col-type" role="columnheader">
            LOẠI
          </div>
          <div className="file-col-date" role="columnheader">
            CẬP NHẬT
          </div>
          <div className="file-col-actions" role="columnheader">
            THAO TÁC
          </div>
        </div>

        <div className="vault-divider-strong" />

        {loading && <SkeletonRows />}

        {!loading && error && (
          <div className="vault-state">
            <div className="vault-state-icon vault-state-icon--error">
              <AlertCircle size={22} strokeWidth={1.8} />
            </div>
            <p className="vault-state-title">Không thể tải danh sách tài liệu</p>
            <p className="vault-state-desc">{error}</p>
            <button type="button" className="btn-action btn-action--view" onClick={onRetry}>
              <RefreshCw size={14} strokeWidth={2} />
              <span>Thử lại</span>
            </button>
          </div>
        )}

        {!loading && !error && files.length === 0 && (
          <div className="vault-state">
            <div className="vault-state-icon">
              <FolderOpen size={22} strokeWidth={1.8} />
            </div>
            <p className="vault-state-title">Chưa có tài liệu nào được duyệt</p>
            <p className="vault-state-desc">
              Các tệp mới trong thư mục Vault_source sẽ xuất hiện để bạn xác nhận khi quét.
            </p>
          </div>
        )}

        {!loading && !error && files.length > 0 && (
          <div role="rowgroup">
            {files.map((file, index) => (
              <div key={file.id}>
                <FileRow
                  file={file}
                  striped={index % 2 === 0}
                  onView={onView}
                  onDownload={onDownload}
                  onOpenMenu={onOpenMenu}
                />
                {index < files.length - 1 && <div className="vault-divider" />}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="vault-divider-strong" />

      <div className="vault-hint-bar">
        <Mouse size={15} strokeWidth={1.75} className="vault-hint-icon" aria-hidden="true" />
        <span>Bấm dấu ba chấm hoặc nhấp chuột phải vào một mục để mở menu thao tác.</span>
      </div>
    </section>
  );
}
