export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Movidos pela Fé">
      <circle cx="32" cy="32" r="32" fill="#18332c" />
      <path
        d="M32 46c-8.5-6.2-14-11-14-17.2C18 23.6 21.6 20 26 20c2.6 0 4.8 1.3 6 3.4C33.2 21.3 35.4 20 38 20c4.4 0 8 3.6 8 8.8C46 35 40.5 39.8 32 46Z"
        fill="#ef8e61"
      />
      <path d="M32 26v12M26.5 31h11" stroke="#fff7ea" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}
