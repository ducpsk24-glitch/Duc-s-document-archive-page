import auroraWave from '../assets/aurora-wave.svg';
import sparkleIcon from '../assets/sparkle.svg';

export default function Banner() {
  return (
    <section className="vault-banner" aria-label="Giới thiệu kho tài liệu">
      <div className="vault-aurora" aria-hidden="true">
        <div className="vault-aurora-glow" />
        <img
          src={auroraWave}
          alt=""
          width={778}
          height={252}
          className="vault-aurora-wave"
        />
      </div>

      <div className="vault-banner-content">
        <div className="vault-pill-tag">
          <span className="vault-pill-dot" aria-hidden="true" />
          <span>KHO CÁ NHÂN</span>
        </div>

        <h1 className="vault-banner-title">Kho tài liệu</h1>
        <p className="vault-banner-desc">
          Xem và tải xuống các tệp, thư mục được lưu trên Google Drive.
        </p>
      </div>

      <div className="vault-banner-credit" aria-hidden="true">
        <img
          src={sparkleIcon}
          alt=""
          width={15}
          height={15}
          className="vault-sparkle-icon"
        />
        <span>GÓC TÀI LIỆU CỦA ĐỨC</span>
      </div>
    </section>
  );
}
