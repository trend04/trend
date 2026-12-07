import Icon from "./Icon";
import "./PageBanner.css";

// 페이지 맨 위 파란 물결 배너 (캘린더, 스터디카페 등에서 같이 사용)
// icon     : 제목 앞 아이콘 이름 (Icon.jsx에 있는 이름)
// title    : 큰 제목
// sub      : 제목 아래 작은 글씨
// subIcon  : sub 앞에 붙일 아이콘 이름 (없으면 생략)
// right    : 오른쪽에 넣을 그림 (없으면 생략)
// children : 제목 아래에 넣을 내용 (예: 통계 카드)
export default function PageBanner({ icon, title, sub, subIcon, right, children }) {
  return (
    <div className="page-banner">
      {/* 배경 물결 */}
      <svg className="page-banner-wave" viewBox="0 0 1200 240" preserveAspectRatio="none">
        <path d="M0 150 C 200 90, 380 210, 600 150 S 1000 70, 1200 140 L1200 240 L0 240 Z" fill="#ffffff" opacity="0.45" />
        <path d="M0 190 C 240 140, 420 230, 680 185 S 1020 130, 1200 190 L1200 240 L0 240 Z" fill="#ffffff" opacity="0.55" />
      </svg>

      <div className="page-banner-left">
        <h1 className="page-banner-title">
          {icon && <span className="page-banner-icon"><Icon name={icon} size={30} /></span>}
          {title}
        </h1>
        {sub && (
          <p className="page-banner-sub">
            {subIcon && <Icon name={subIcon} size={17} />}
            {sub}
          </p>
        )}
        {children}
      </div>

      {right && <div className="page-banner-right">{right}</div>}
    </div>
  );
}