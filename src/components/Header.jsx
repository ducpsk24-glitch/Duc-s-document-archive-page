import { Folder } from 'lucide-react';
import googleDriveIcon from '../assets/google-drive.svg';

export default function Header() {
  return (
    <header className="vault-header">
      <div className="vault-header-bar">
        <div className="vault-brand">
          <div aria-hidden="true">
            <img src="/favicon.svg" alt="" />
          </div>
          <div className="vault-brand-text">
            <p className="vault-brand-title">trang lưu trữ tài liệu của Đức</p>
            <p className="vault-brand-subtitle">từ google drive</p>
          </div>
        </div>

        <div className="vault-drive-badge">
          <img
            src={googleDriveIcon}
            alt="Google Drive"
            width={16}
            height={16}
            className="vault-drive-badge-icon"
          />
          <span>Google Drive</span>
        </div>
      </div>

      <div className="vault-header-divider" />
    </header>
  );
}
