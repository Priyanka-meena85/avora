/** Keyless Google Maps embed for a place name. Lazy-loaded, no cookies sent until it scrolls into view. */
export default function MapEmbed({ query, title }: { query: string; title: string }) {
  return (
    <iframe
      title={title}
      src={`https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`}
      loading="lazy"
      referrerPolicy="no-referrer-when-downgrade"
      className="h-72 w-full rounded-sm border-0"
      allowFullScreen
    />
  );
}
