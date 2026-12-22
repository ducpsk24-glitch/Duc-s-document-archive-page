import { useEffect, useState } from 'react';
import { ExternalLink, Eye, EyeOff, Loader2, Lock, X } from 'lucide-react';
import { unlockFile } from '../lib/api';

export default function UnlockModal({ file, action, onClose, onUnlocked }) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fallbackUrl, setFallbackUrl] = useState('');

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === 'Escape' && !submitting) onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose, submitting]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!password) {
      setError('Vui lòng nhập mật khẩu.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const urls = await unlockFile(file.id, password);
      const targetUrl =
        action === 'download'
          ? urls?.downloadUrl || urls?.viewUrl
          : urls?.viewUrl || urls?.downloadUrl;

      if (!targetUrl) {
        setError('Không tìm thấy liên kết Google Drive cho tài liệu này.');
        setSubmitting(false);
        return;
      }

      const opened = window.open(targetUrl, '_blank', 'noopener,noreferrer');
      onUnlocked?.(file, action);
      if (opened) {
        onClose();
      } else {
        setFallbackUrl(targetUrl);
        setSubmitting(false);
      }
    } catch (err) {
      setError(err.message || 'Mật khẩu không chính xác.');
      setSubmitting(false);
    }
  };

  const actionLabel = action === 'download' ? 'tải xuống' : 'xem';

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="unlock-modal-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div className="modal-card" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-group">
            <div className="modal-icon modal-icon--lavender">
              <Lock size={18} strokeWidth={1.9} />
            </div>
            <div>
              <h3 id="unlock-modal-title" className="modal-title">
                Tài liệu được bảo vệ
              </h3>
              <p className="modal-subtitle">
                Nhập mật khẩu để {actionLabel} tệp này
              </p>
            </div>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            disabled={submitting}
            aria-label="Đóng"
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-file-pill" title={file.name}>
          {file.name}
        </div>

        {fallbackUrl ? (
          <div className="modal-body">
            <p className="modal-hint">
              Đã xác minh mật khẩu thành công. Trình duyệt đã chặn tự động mở tab mới — bấm nút
              bên dưới để {actionLabel} tài liệu.
            </p>
            <div className="modal-actions">
              <button type="button" className="btn-modal btn-modal--ghost" onClick={onClose}>
                Đóng
              </button>
              <a
                href={fallbackUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-modal btn-modal--primary"
                onClick={onClose}
              >
                <ExternalLink size={15} />
                <span>Mở liên kết Drive</span>
              </a>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="modal-body">
            <label className="form-field">
              <span className="form-label">Mật khẩu mở khóa</span>
              <div className="input-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Nhập mật khẩu..."
                  autoFocus
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="input-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            {error && <p className="form-error">{error}</p>}

            <div className="modal-actions">
              <button
                type="button"
                className="btn-modal btn-modal--ghost"
                onClick={onClose}
                disabled={submitting}
              >
                Hủy
              </button>
              <button
                type="submit"
                className="btn-modal btn-modal--primary"
                disabled={submitting}
              >
                {submitting && <Loader2 size={15} className="spin" />}
                <span>{action === 'download' ? 'Mở khóa & Tải xuống' : 'Mở khóa & Xem'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
