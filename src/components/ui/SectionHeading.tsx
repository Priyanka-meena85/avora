export default function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  dark = false,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  dark?: boolean;
}) {
  const alignClasses =
    align === "center" ? "text-center items-center mx-auto" : "text-left items-start";

  return (
    <div className={`flex flex-col gap-4 ${alignClasses}`}>
      {eyebrow && (
        <span className={`text-[12px] font-semibold uppercase tracking-[0.2em] ${dark ? "text-gold" : "text-gold-deep"}`}>
          {eyebrow}
        </span>
      )}
      <h2
        className={`font-display text-4xl md:text-5xl font-medium text-balance max-w-2xl ${
          dark ? "text-white" : "text-forest"
        }`}
      >
        {title}
      </h2>
      {description && (
        <p
          className={`text-base max-w-xl leading-relaxed ${
            dark ? "text-white/70" : "text-charcoal/70"
          }`}
        >
          {description}
        </p>
      )}
    </div>
  );
}
