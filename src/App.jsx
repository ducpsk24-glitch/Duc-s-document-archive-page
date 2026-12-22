import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AdminActionModal from './components/AdminActionModal';
import Banner from './components/Banner';
import FileActionMenu from './components/FileActionMenu';
import FileTable from './components/FileTable';
import Header from './components/Header';
import NewFileModal from './components/NewFileModal';
import Toast from './components/Toast';
import UnlockModal from './components/UnlockModal';
import { fetchFiles, scanNewFiles } from './lib/api';
import { getFileKind } from './lib/fileMeta';
import './App.css';

const DISMISSED_SCAN_KEY = 'vault_dismissed_scan_ids';

function loadDismissedIds() {
  try {
    const raw = sessionStorage.getItem(DISMISSED_SCAN_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function saveDismissedIds(idSet) {
  try {
    sessionStorage.setItem(DISMISSED_SCAN_KEY, JSON.stringify([...idSet]));
  } catch {
    // Ignore storage quota errors
  }
}

export default function App() {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [newFilesQueue, setNewFilesQueue] = useState([]);
  const [activeMenu, setActiveMenu] = useState(null);
  const [unlockTarget, setUnlockTarget] = useState(null);
  const [adminTarget, setAdminTarget] = useState(null);
  const [adminToken, setAdminToken] = useState('');
  const [toast, setToast] = useState(null);

  const scanStartedRef = useRef(false);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = 'success') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 4200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const loadFiles = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchFiles();
      setFiles(list);
    } catch (err) {
      setError(err.message || 'Không thể kết nối tới máy chủ backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchFiles()
      .then((list) => {
        if (!active) return;
        setFiles(list);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Không thể kết nối tới máy chủ backend.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Run scan once per session to prompt for new/pending files in Vault_source
  useEffect(() => {
    if (scanStartedRef.current) return;
    scanStartedRef.current = true;

    const runScan = async () => {
      try {
        const scanned = await scanNewFiles();
        const dismissed = loadDismissedIds();
        const pending = scanned.filter((item) => {
          if (!item?.id || dismissed.has(item.id)) return false;
          const status = (item.status || '').toLowerCase();
          return !status || status === 'new' || status === 'pending';
        });
        if (pending.length > 0) {
          setNewFilesQueue(pending);
        }
      } catch {
        // Scanning is non-blocking; ignore silently so main vault remains usable
      }
    };

    runScan();
  }, []);

  const counts = useMemo(() => {
    let folders = 0;
    let regularFiles = 0;
    for (const item of files) {
      if (getFileKind(item).isFolder) {
        folders += 1;
      } else {
        regularFiles += 1;
      }
    }
    return { folders, regularFiles };
  }, [files]);

  const handleOpenLink = useCallback(
    (file, action) => {
      if (file.isProtected) {
        setUnlockTarget({ file, action });
        return;
      }

      const url =
        action === 'download'
          ? file.downloadUrl || file.viewUrl
          : file.viewUrl || file.downloadUrl;

      if (!url) {
        showToast('Không tìm thấy liên kết Google Drive cho tài liệu này.', 'error');
        return;
      }

      window.open(url, '_blank', 'noopener,noreferrer');
    },
    [showToast]
  );

  const handleOpenMenu = useCallback((file, position) => {
    setActiveMenu({ file, position });
  }, []);

  const handleScanHandled = useCallback(
    (fileId, decision, message) => {
      const dismissed = loadDismissedIds();
      dismissed.add(fileId);
      saveDismissedIds(dismissed);
      showToast(message, 'success');
      if (decision === 'approve') {
        loadFiles();
      }
    },
    [loadFiles, showToast]
  );

  const handleDismissScanModal = useCallback(() => {
    const dismissed = loadDismissedIds();
    for (const item of newFilesQueue) {
      if (item?.id) dismissed.add(item.id);
    }
    saveDismissedIds(dismissed);
    setNewFilesQueue([]);
  }, [newFilesQueue]);

  return (
    <div className="vault-shell">
      <div className="vault-container">
        <Header />

        <main className="vault-main">
          <Banner />

          <FileTable
            files={files}
            loading={loading}
            error={error}
            onRetry={loadFiles}
            onView={(file) => handleOpenLink(file, 'view')}
            onDownload={(file) => handleOpenLink(file, 'download')}
            onOpenMenu={handleOpenMenu}
          />
        </main>

        <footer className="vault-footer">
          <div className="vault-footer-source">
            <span className="vault-footer-dot" aria-hidden="true" />
            <span>Lưu trữ trên Google Drive</span>
          </div>

          <p className="vault-footer-stats">
            {counts.folders} thư mục &nbsp;·&nbsp; {counts.regularFiles} tệp
          </p>
        </footer>
        <div className="copyright">
          <span>copyright©2026 - DucShell</span>
        </div>
      </div>

      {activeMenu && (
        <FileActionMenu
          file={activeMenu.file}
          position={activeMenu.position}
          onClose={() => setActiveMenu(null)}
          onSetPassword={(file) => setAdminTarget({ mode: 'password', file })}
          onRemove={(file) => setAdminTarget({ mode: 'remove', file })}
        />
      )}

      {unlockTarget && (
        <UnlockModal
          file={unlockTarget.file}
          action={unlockTarget.action}
          onClose={() => setUnlockTarget(null)}
          onUnlocked={(file, action) =>
            showToast(
              `Đã mở khóa "${file.name}" (${action === 'download' ? 'tải xuống' : 'xem'}).`
            )
          }
        />
      )}

      {adminTarget && (
        <AdminActionModal
          mode={adminTarget.mode}
          file={adminTarget.file}
          savedAdminToken={adminToken}
          onSaveAdminToken={setAdminToken}
          onClose={() => setAdminTarget(null)}
          onSuccess={(message) => {
            showToast(message, 'success');
            loadFiles();
          }}
        />
      )}

      {newFilesQueue.length > 0 && (
        <NewFileModal
          files={newFilesQueue}
          savedAdminToken={adminToken}
          onSaveAdminToken={setAdminToken}
          onHandled={handleScanHandled}
          onClose={handleDismissScanModal}
        />
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
    
  );
}
