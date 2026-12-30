interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className = "" }: BrandLogoProps) {
  return (
    <span className={`brand-lockup ${className}`.trim()}>
      <svg className="brand-mark" viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <rect x="1" y="1" width="34" height="34" rx="9" fill="#122238" stroke="#D7E4F5" strokeOpacity=".2" />
        <path d="M4.5 28H31.5" stroke="#91A6C1" strokeOpacity=".45" strokeLinecap="round" />
        <path d="M5.5 27V19h6v8m1 0V14h5v13m1 0V9l2.5-4L23 9v18m1 0V17h6v10" fill="#263D58" />
        <path d="M8 21v1m6.5-5v1m0 3v1m5-8v1m0 3v1m0 3v1m5-4v1m3 2v1" stroke="#9FB2CA" strokeOpacity=".76" strokeLinecap="round" />
        <path d="M20.5 9.5v1" stroke="#F2B36B" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <span className="brand-wordmark">members<span className="brand-dot">.</span></span>
    </span>
  );
}
