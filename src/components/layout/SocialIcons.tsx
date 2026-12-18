import { siteConfig } from "@/config/site";

const paths: Record<string, string> = {
  facebook:
    "M14.5 21v-7.6h2.6l.4-3h-3V8.3c0-.9.2-1.5 1.5-1.5h1.6V4.1C16.9 4 16 4 14.9 4c-2.2 0-3.7 1.3-3.7 3.8v2.6H8.6v3h2.6V21h3.3Z",
  instagram:
    "M8 3.5h8A4.5 4.5 0 0 1 20.5 8v8a4.5 4.5 0 0 1-4.5 4.5H8A4.5 4.5 0 0 1 3.5 16V8A4.5 4.5 0 0 1 8 3.5Zm0 1.7A2.8 2.8 0 0 0 5.2 8v8A2.8 2.8 0 0 0 8 18.8h8a2.8 2.8 0 0 0 2.8-2.8V8A2.8 2.8 0 0 0 16 5.2H8Zm4 2.6A4.2 4.2 0 1 1 7.8 12 4.2 4.2 0 0 1 12 7.8Zm0 1.7A2.5 2.5 0 1 0 14.5 12 2.5 2.5 0 0 0 12 9.5Zm4.6-2.8a1 1 0 1 1-1 1 1 1 0 0 1 1-1Z",
  youtube:
    "M21.6 7.6a2.8 2.8 0 0 0-2-2C17.9 5.1 12 5.1 12 5.1s-5.9 0-7.6.5a2.8 2.8 0 0 0-2 2A29 29 0 0 0 2 12a29 29 0 0 0 .4 4.4 2.8 2.8 0 0 0 2 2c1.7.5 7.6.5 7.6.5s5.9 0 7.6-.5a2.8 2.8 0 0 0 2-2A29 29 0 0 0 22 12a29 29 0 0 0-.4-4.4ZM10 15.3V8.7L15.8 12Z",
  linkedin:
    "M6.9 8.6H3.8V20h3.1V8.6ZM5.4 4a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6ZM20.2 20h-3.1v-5.9c0-1.4 0-3.2-2-3.2s-2.3 1.5-2.3 3.1V20H9.8V8.6h3v1.6h.1a3.3 3.3 0 0 1 3-1.6c3.2 0 3.8 2.1 3.8 4.8V20Z",
  twitter:
    "M18.9 4h2.8l-6.2 7 7.2 9.6h-5.6l-4.4-5.8L7.4 20.6H4.6l6.6-7.5L4.3 4H10l4 5.3Zm-1 15.1h1.5L8.2 5.5H6.6Z",
  pinterest:
    "M12 3.5a8.5 8.5 0 0 0-3.1 16.4c0-.7-.1-1.8.1-2.6l1.1-4.9s-.3-.6-.3-1.4c0-1.3.8-2.3 1.7-2.3.8 0 1.2.6 1.2 1.3 0 .8-.5 2-.8 3.1-.2 1 .5 1.7 1.4 1.7 1.7 0 2.9-2.2 2.9-4.7 0-2-1.3-3.4-3.7-3.4-2.7 0-4.4 2-4.4 4.2 0 .8.3 1.6.7 2.1.1.1.1.2.1.3l-.3 1.1c0 .2-.1.2-.3.1-1.2-.5-1.9-2.2-1.9-3.5 0-2.9 2.1-5.5 6-5.5 3.2 0 5.6 2.3 5.6 5.2 0 3.1-2 5.6-4.7 5.6-.9 0-1.8-.5-2.1-1.1l-.6 2.2c-.2.8-.8 1.9-1.2 2.5A8.5 8.5 0 1 0 12 3.5Z",
};

export default function SocialIcons({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {Object.entries(siteConfig.socials).map(([key, href]) => (
        <a
          key={key}
          href={href}
          aria-label={key}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 text-white/90 transition-all duration-200 hover:-translate-y-0.5 hover:border-gold hover:bg-gold hover:text-forest"
        >
          <svg viewBox="0 0 24 24" width={15} height={15} fill="currentColor">
            <path d={paths[key]} />
          </svg>
        </a>
      ))}
    </div>
  );
}
