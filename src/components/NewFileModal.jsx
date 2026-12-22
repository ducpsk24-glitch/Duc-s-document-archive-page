import { useEffect, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { submitFileDecision } from '../lib/api';
import { getDisplayFileName, getFileKind, OWNER_EMAIL } from '../lib/fileMeta';
import FileTypeIcon from './FileTypeIcon';

export default function NewFileModal({
  files,
  savedAdminToken,
  onSaveAdminToken,
  onHandled,
  onClose,
}) {
  const [index, setIndex] = useState(0);
  const [pendingDecision, setPendingDecision] = useState(null);
  const [adminToken, setAdminToken] = useState(savedAdminToken || '');
  const [password, setPassword] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const currentFile = files[index];
  const displayName = currentFile ? getDisplayFileName(currentFile) : '';
  const kind = currentFile ? getFileKind(currentFile) : null;

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === 'Escape' && !submitting) onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose, submitting]);

  if (!currentFile) return null;

  const advance = (decision, message) => {
    onHandled(currentFile.id, decision, message);
    if (index + 1 < files.length) {
      setPendingDecision(null);
      setPassword('');
      setError('');
      setIndex((prev) => prev + 1);
    } else {
      onClose();
    }
  };

  const executeDecision = async (decision) => {
    const token = adminToken.trim();
    if (!token) {
      setPendingDecision(decision);
      setError('');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await submitFileDecision({
        id: currentFile.id,
        decision,
        adminToken: token,
        password: decision === 'approve' && password ? password : undefined,
        file: currentFile,
      });
      onSaveAdminToken(token);
      advance(
        decision,
        decision === 'approve'
          ? `Đã thêm "${displayName}" vào trang web.`
          : `Đã bỏ qua "${displayName}".`
      );
    } catch (err) {
      setPendingDecision(decision);
      setError(err.message || 'Không thể lưu quyết định. Vui lòng kiểm tra mã Admin.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmForm = (event) => {
    event.preventDefault();
    if (!pendingDecision) return;
    if (!adminToken.trim()) {
      setError('Vui lòng nhập mã Admin để xác nhận.');
      return;
    }
    executeDecision(pendingDecision);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scan-modal-title"
    >
      <div className="modal-card modal-card--wide" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-group">
            <div className="modal-icon modal-icon--lavender">
              <Sparkles size={18} strokeWidth={1.9} />
            </div>
            <div>
              <h3 id="scan-modal-title" className="modal-title">
                Phát hiện tài liệu mới
              </h3>
              <p className="modal-subtitle">
                Mục {index + 1} / {files.length} trong thư mục Vault_source
              </p>
            </div>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            disabled={submitting}
            aria-label="Để sau"
          >
            <X size={16} />
          </button>
        </div>

        <div className="scan-file-preview">
          <div
            className="file-icon-box"
            style={{
              backgroundColor: kind.iconBg,
              borderColor: kind.iconBorder,
              color: kind.color,
            }}
          >
            <FileTypeIcon category={kind.category} size={20} />
          </div>
          <div className="scan-file-text">
            <p className="scan-question">
              Bạn có muốn đưa <strong>{displayName}</strong> vào trang web này không?
            </p>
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
        </div>

        {pendingDecision === null ? (
          <div className="modal-actions modal-actions--split">
            <button
              type="button"
              className="btn-modal btn-modal--ghost"
              onClick={() => {
                if (savedAdminToken) {
                  executeDecision('ignore');
                } else {
                  setPendingDecision('ignore');
                }
              }}
              disabled={submitting}
            >
              Không, bỏ qua
            </button>
            <button
              type="button"
              className="btn-modal btn-modal--primary"
              onClick={() => setPendingDecision('approve')}
              disabled={submitting}
            >
              <Check size={15} />
              <span>Có, thêm vào web</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleConfirmForm} className="modal-body">
            {pendingDecision === 'approve' && (
              <label className="form-field">
                <span className="form-label">Đặt mật khẩu bảo vệ (tùy chọn)</span>
                <div className="input-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="form-input"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Để trống nếu muốn chia sẻ công khai..."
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
                  autoFocus={!savedAdminToken}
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
                onClick={() => {
                  setPendingDecision(null);
                  setError('');
                }}
                disabled={submitting}
              >
                Quay lại
              </button>
              <button
                type="submit"
                className={`btn-modal ${
                  pendingDecision === 'approve' ? 'btn-modal--primary' : 'btn-modal--danger'
                }`}
                disabled={submitting}
              >
                {submitting && <Loader2 size={15} className="spin" />}
                <span>
                  {pendingDecision === 'approve' ? 'Xác nhận thêm' : 'Xác nhận bỏ qua'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
