import { siteConfig } from "@/config/site";

export default function WhatsAppButton() {
  const digits = siteConfig.supportPhone.replace(/\D/g, "");
  const href = `https://wa.me/${digits}?text=${encodeURIComponent(
    `Hi ${siteConfig.name}, I'd like to know more about your tour packages.`
  )}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed bottom-24 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-xl transition-transform duration-200 hover:scale-105 active:scale-95"
    >
      <svg viewBox="0 0 24 24" width={28} height={28} fill="currentColor" aria-hidden="true">
        <path d="M12 2.5A9.5 9.5 0 0 0 3.6 16.8L2.5 21.5l4.8-1.26A9.5 9.5 0 1 0 12 2.5Zm0 1.8a7.7 7.7 0 1 1-4.1 14.2l-.3-.18-2.8.74.75-2.73-.2-.3A7.7 7.7 0 0 1 12 4.3Zm-2.9 3.9c-.2 0-.5 0-.7.3-.2.3-.9.9-.9 2.1s.9 2.4 1 2.6c.1.2 1.8 2.9 4.5 4 .6.3 1.1.4 1.5.5.6.2 1.2.2 1.6.1.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2-.1-.1-.2-.2-.5-.3-.3-.2-1.5-.8-1.8-.9-.2-.1-.4-.1-.6.1-.2.3-.6.9-.8 1.1-.1.2-.3.2-.5.1-.3-.1-1.1-.4-2.1-1.3-.8-.7-1.3-1.6-1.5-1.8-.1-.3 0-.4.1-.6l.4-.5c.1-.2.2-.3.2-.5.1-.2 0-.4 0-.5-.1-.1-.6-1.5-.8-2-.2-.5-.4-.4-.6-.4Z" />
      </svg>
    </a>
  );
}
