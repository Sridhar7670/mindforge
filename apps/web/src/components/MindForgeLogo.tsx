import Link from "next/link";

interface MindForgeLogoProps {
  size?: "sm" | "md";
  href?: string;
}

export function MindForgeLogo({ size = "md", href = "/" }: MindForgeLogoProps) {
  const iconBox = size === "sm" ? "h-8 w-8 rounded-lg" : "h-9 w-9 rounded-[10px]";
  const textSize = size === "sm" ? "text-lg" : "text-xl";

  const content = (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`${iconBox} relative flex items-center justify-center bg-gradient-to-br from-[#8B5CF6] to-[#6366F1] shadow-[0_0_20px_rgba(139,92,246,0.35)]`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5 text-white"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 17 L9.5 8 L13 15 L16.5 10.5 L19 17 Z" fill="currentColor" fillOpacity="0.2" />
          <circle cx="9.5" cy="8" r="1.4" fill="#22D3EE" stroke="none" />
          <circle cx="16.5" cy="10.5" r="1.4" fill="#F8FAFC" stroke="none" />
          <path d="M5 17 L9.5 8 L13 15 L16.5 10.5 L19 17" />
        </svg>
      </span>
      <span className={`${textSize} font-bold tracking-tight text-[#F8FAFC]`}>
        Mind<span className="text-[#A78BFA]">Forge</span>
      </span>
    </span>
  );

  if (href) {
    return (
      <Link href={href} className="inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] rounded-lg">
        {content}
      </Link>
    );
  }

  return content;
}
