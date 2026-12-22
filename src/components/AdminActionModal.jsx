import { useEffect, useState } from 'react';
import { Eye, EyeOff, KeyRound, Loader2, ShieldCheck, Trash2, X } from 'lucide-react';
import { removeFile, setFilePassword } from '../lib/api';
import { OWNER_EMAIL } from '../lib/fileMeta';

export default function AdminActionModal({
  mode,
  file,
  savedAdminToken,
  onSaveAdminToken,
  onClose,
  onSuccess,
}) {
  const [adminToken, setAdminToken] = useState(savedAdminToken || '');
  const [newPassword, setNewPassword] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isRemove = mode === 'remove';
  const isProtected = Boolean(file?.isProtected);

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === 'Escape' && !submitting) onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose, submitting]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const token = adminToken.trim();
    if (!token) {
      setError('Vui lòng nhập mã Admin (chủ sở hữu).');
      return;
    }

    if (!isRemove && !newPassword) {
      setError('Vui lòng nhập mật khẩu mới cho tài liệu.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      if (isRemove) {
        await removeFile(file.id, token);
        onSaveAdminToken(token);
        onSuccess(`Đã gỡ "${file.name}" khỏi trang (file gốc trên Drive vẫn được giữ nguyên).`);
      } else {
        await setFilePassword(file.id, token, newPassword);
        onSaveAdminToken(token);
        onSuccess(
          isProtected
            ? `Đã đổi mật khẩu cho "${file.name}".`
            : `Đã đặt mật khẩu bảo vệ cho "${file.name}".`
        );
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Thao tác thất bại. Vui lòng kiểm tra mã Admin.');
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div className="modal-card" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-group">
            <div className={`modal-icon ${isRemove ? 'modal-icon--danger' : 'modal-icon--lavender'}`}>
              {isRemove ? (
                <Trash2 size={18} strokeWidth={1.9} />
              ) : (
                <KeyRound size={18} strokeWidth={1.9} />
              )}
            </div>
            <div>
              <h3 id="admin-modal-title" className="modal-title">
                {isRemove
                  ? 'Gỡ khỏi trang của tôi'
                  : isProtected
                    ? 'Đổi mật khẩu tài liệu'
                    : 'Đặt mật khẩu tài liệu'}
              </h3>
              <p className="modal-subtitle">
                Chỉ dành cho chủ sở hữu ({OWNER_EMAIL})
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

        <form onSubmit={handleSubmit} className="modal-body">
          {isRemove && (
            <p className="modal-hint">
              Tài liệu sẽ bị ẩn khỏi trang web này. Tệp gốc trên Google Drive sẽ không bị xóa.
            </p>
          )}

          {!isRemove && (
            <label className="form-field">
              <span className="form-label">
                {isProtected ? 'Mật khẩu mới' : 'Mật khẩu bảo vệ'}
              </span>
              <div className="input-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  placeholder="Nhập mật khẩu cho tệp..."
                  autoFocus={!savedAdminToken ? false : true}
                  autoComplete="new-password"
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
          )}

          <label className="form-field">
            <span className="form-label">
              <ShieldCheck size={13} />
              <span>Mã Admin ({OWNER_EMAIL})</span>
            </span>
            <div className="input-wrap">
              <input
                type={showToken ? 'text' : 'password'}
                className="form-input"
                value={adminToken}
                onChange={(event) => setAdminToken(event.target.value)}
                placeholder="Nhập ADMIN_TOKEN..."
                autoFocus={isRemove || !savedAdminToken}
                autoComplete="off"
              />
              <button
                type="button"
                className="input-toggle"
                onClick={() => setShowToken((prev) => !prev)}
                aria-label={showToken ? 'Ẩn mã Admin' : 'Hiện mã Admin'}
              >
                {showToken ? <EyeOff size={16} /> : <Eye size={16} />}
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
              className={`btn-modal ${isRemove ? 'btn-modal--danger' : 'btn-modal--primary'}`}
              disabled={submitting}
            >
              {submitting && <Loader2 size={15} className="spin" />}
              <span>{isRemove ? 'Gỡ khỏi trang' : 'Lưu mật khẩu'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
