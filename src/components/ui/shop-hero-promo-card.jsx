import React from 'react'

/*
From Uiverse.io by sahilxkhadka - https://uiverse.io/sahilxkhadka/rotten-sloth-50
MIT License, Copyright (c) sahilxkhadka (Sahil Khadka)
*/

export function ShopHeroPromoCard({
  title,
  subtitle,
  img,
  icon = '🎧',
  visualScale = 1,
  gradientId = 'shop-hero-promo-grad',
  className = '',
  style,
}) {
  return (
    <article className={`shop-hero-promo ${className}`.trim()} style={style}>
      <svg
        fill="none"
        viewBox="0 0 342 175"
        height="175"
        width="342"
        xmlns="http://www.w3.org/2000/svg"
        className="shop-hero-promo__background"
        aria-hidden
        preserveAspectRatio="none"
      >
        <path
          fill={`url(#${gradientId})`}
          d="M0 66.4396C0 31.6455 0 14.2484 11.326 5.24044C22.6519 -3.76754 39.6026 0.147978 73.5041 7.97901L307.903 62.1238C324.259 65.9018 332.436 67.7909 337.218 73.8031C342 79.8154 342 88.2086 342 104.995V131C342 151.742 342 162.113 335.556 168.556C329.113 175 318.742 175 298 175H44C23.2582 175 12.8873 175 6.44365 168.556C0 162.113 0 151.742 0 131V66.4396Z"
        />
        <defs>
          <linearGradient
            gradientUnits="userSpaceOnUse"
            y2="128"
            x2="354.142"
            y1="128"
            x1="0"
            id={gradientId}
          >
            <stop stopColor="#5936B4" />
            <stop stopColor="#362A84" offset="1" />
          </linearGradient>
        </defs>
      </svg>

      <div
        className="shop-hero-promo__visual"
        aria-hidden
        style={{ transform: `scale(${visualScale})` }}
      >
        <img
          src={img}
          alt=""
          onError={(event) => {
            event.currentTarget.style.display = 'none'
            const fallback = event.currentTarget.nextElementSibling
            if (fallback) fallback.style.display = 'flex'
          }}
        />
        <span className="shop-hero-promo__fallback">{icon}</span>
      </div>

      <div className="shop-hero-promo__copy">
        <p className="shop-hero-promo__main-text">{title}</p>
        <p className="shop-hero-promo__text-gray">{subtitle}</p>
      </div>

      <style>{`
        .shop-hero-promo {
          width: 300px;
          height: 148px;
          position: relative;
          padding: 14px 16px 16px;
          color: #fff;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          align-items: flex-start;
          box-sizing: border-box;
          overflow: visible;
          direction: ltr;
          flex-shrink: 0;
        }

        .shop-hero-promo__background {
          position: absolute;
          inset: 0 0 auto 0;
          width: 100%;
          height: 140px;
          z-index: 0;
          pointer-events: none;
          filter: drop-shadow(0 10px 18px rgba(57, 36, 140, 0.42));
        }

        .shop-hero-promo__visual {
          position: absolute;
          right: -10px;
          top: -22px;
          z-index: 3;
          /* גודל קבוע — לא מצטמצם עם הצורה */
          width: 158px;
          height: 148px;
          display: flex;
          align-items: flex-end;
          justify-content: center;
          pointer-events: none;
          transform-origin: center bottom;
        }

        .shop-hero-promo__visual img {
          width: 100%;
          height: 100%;
          object-fit: contain;
          object-position: center bottom;
          /* רקע שחור של האסט נעלם מול הגרדיאנט והרקע הכהה */
          mix-blend-mode: lighten;
          filter: drop-shadow(0 10px 18px rgba(0, 0, 0, 0.35));
          background: none;
        }

        .shop-hero-promo__fallback {
          display: none;
          width: 100%;
          height: 100%;
          align-items: center;
          justify-content: center;
          font-size: 64px;
          filter: drop-shadow(0 10px 16px rgba(0, 0, 0, 0.3));
        }

        .shop-hero-promo__copy {
          position: relative;
          z-index: 2;
          display: flex;
          flex-direction: column;
          justify-content: center;
          gap: 6px;
          max-width: 48%;
          margin-top: 4px;
          margin-right: auto;
          margin-left: 0;
          align-self: flex-start;
          direction: rtl;
          text-align: left;
        }

        .shop-hero-promo__main-text {
          margin: 0;
          font-family: 'Exo 2', sans-serif;
          font-size: clamp(20px, 5.6vw, 28px);
          font-weight: 800;
          line-height: 1.1;
          color: #fff;
          text-shadow: 0 4px 12px rgba(0, 0, 0, 0.28);
        }

        .shop-hero-promo__text-gray {
          margin: 0;
          font-family: 'Exo 2', sans-serif;
          font-size: 12px;
          font-weight: 600;
          line-height: 1.3;
          color: rgba(235, 235, 245, 0.72);
        }
      `}</style>
    </article>
  )
}

export default ShopHeroPromoCard
