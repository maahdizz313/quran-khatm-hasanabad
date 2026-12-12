export default function NooraLogo({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        <linearGradient id="nooraGold" x1="4" y1="2" x2="28" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="50%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      <path
        d="M16 2L19.2 5.8L24 5.8L24.2 10.6L28 14L24.2 17.4L24 22.2L19.2 22.2L16 26L12.8 22.2L8 22.2L7.8 17.4L4 14L7.8 10.6K8 5.8L12.8 5.8L16 2Z"
        stroke="url(#nooraGold)"
        strokeWidth="1.5"
        fill="rgba(251, 191, 36, 0.12)"
      />
      <path
        d="M9.5 13.5C11.8 12.6 14.2 12.9 16 14.2C17.8 12.9 20.2 12.6 22.5 13.5V20.5C20.2 19.6 17.8 19.9 16 21.2C14.2 19.9 11.8 19.6 9.5 20.5V13.5Z"
        stroke="url(#nooraGold)"
        strokeWidth="1.8"
        strokeLinejoin="round"
        fill="rgba(254, 243, 199, 0.18)"
      />
      <path d="M16 14.2V21.2" stroke="url(#nooraGold)" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="16" cy="8.8" r="1.5" fill="#FFFBEB" />
      <path d="M16 6.2V7.2M16 10.4V11.4M13.4 8.8H14.4M17.6 8.8H18.6" stroke="#FFFBEB" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}