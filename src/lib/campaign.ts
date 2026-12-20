const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Plain-text campaign body -> safe HTML (escaped, paragraphs/line breaks) with an unsubscribe footer. */
export function campaignHtml(body: string, unsubscribeUrl: string): string {
  const paragraphs = body
    .split(/\n{2,}/)
    .map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
  return `${paragraphs}<hr><p style="font-size:12px;color:#666">You receive this because you subscribed to our newsletter. <a href="${esc(unsubscribeUrl)}">Unsubscribe</a></p>`;
}
