import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { KeyRound, Trash2, X } from 'lucide-react';

const MENU_WIDTH = 256;
const VIEWPORT_MARGIN = 12;

export default function FileActionMenu({
  file,
  position,
  onClose,
  onSetPassword,
  onRemove,
}) {
  const menuRef = useRef(null);
  const [coords, setCoords] = useState({ left: position.x, top: position.y });

  useLayoutEffect(() => {
    const el = menuRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    let left = position.x;
    let top = position.y;

    if (left + rect.width > window.innerWidth - VIEWPORT_MARGIN) {
      left = window.innerWidth - rect.width - VIEWPORT_MARGIN;
    }
    if (left < VIEWPORT_MARGIN) {
      left = VIEWPORT_MARGIN;
    }
    if (top + rect.height > window.innerHeight - VIEWPORT_MARGIN) {
      top = Math.max(VIEWPORT_MARGIN, position.y - rect.height - 8);
    }
    setCoords({ left, top });
  }, [position]);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        onClose();
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    const handleScrollOrResize = () => onClose();

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [onClose]);

  const isProtected = Boolean(file?.isProtected);

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label={`Thao tác cho ${file?.name || 'tài liệu'}`}
      className="action-menu"
      style={{
        left: `${coords.left}px`,
        top: `${coords.top}px`,
        width: `${MENU_WIDTH}px`,
      }}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div className="action-menu-header">
        <span>THAO TÁC</span>
        <button
          type="button"
          className="action-menu-close"
          onClick={onClose}
          aria-label="Đóng menu"
        >
          <X size={15} strokeWidth={1.8} />
        </button>
      </div>

      <div className="action-menu-divider" />

      <button
        type="button"
        role="menuitem"
        className="action-menu-item action-menu-item--password"
        onClick={() => {
          onClose();
          onSetPassword(file);
        }}
      >
        <KeyRound size={17} strokeWidth={1.8} className="action-menu-icon" />
        <div className="action-menu-item-text">
          <span className="action-menu-item-title">
            {isProtected ? 'Đổi mật khẩu' : 'Đặt mật khẩu'}
          </span>
          <span className="action-menu-item-sub">
            {isProtected ? 'Cập nhật mật khẩu bảo vệ tệp' : 'Khóa tệp trước khi xem/tải'}
          </span>
        </div>
      </button>

      <button
        type="button"
        role="menuitem"
        className="action-menu-item action-menu-item--danger"
        onClick={() => {
          onClose();
          onRemove(file);
        }}
      >
        <Trash2 size={17} strokeWidth={1.8} className="action-menu-icon" />
        <div className="action-menu-item-text">
          <span className="action-menu-item-title">Gỡ khỏi trang của tôi</span>
          <span className="action-menu-item-sub">Remove on my site</span>
        </div>
      </button>
    </div>
  );
}
