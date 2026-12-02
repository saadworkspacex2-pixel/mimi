/**
 * Words out of html, and html that has been through a word processor.
 *
 * Pasting from Word (or Google Docs) carries a whole <style> block and a load
 * of mso- declarations with it. None of that belongs in a love letter, so it
 * gets stripped twice: once on the way in, and once when we make the plain
 * version we search and preview with.
 */

const BLOCK_TAGS = /<(script|style|xml|meta|link|title|head)\b[^>]*>[\s\S]*?<\/\1>/gi;
const VOID_JUNK = /<(script|style|xml|meta|link|title)\b[^>]*\/?>/gi;
const COMMENTS = /<!--[\s\S]*?-->/g;

/** the readable text of a piece of html, never the css inside it */
export function plainText(html: string): string {
  return html
    .replace(BLOCK_TAGS, ' ')
    .replace(VOID_JUNK, ' ')
    .replace(COMMENTS, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** pasted html, minus everything a word processor dragged in with it */
export function cleanPastedHtml(html: string): string {
  const stripped = html
    .replace(BLOCK_TAGS, '')
    .replace(VOID_JUNK, '')
    .replace(COMMENTS, '')
    .replace(/<\/?(html|body|head)[^>]*>/gi, '');
  if (typeof document === 'undefined') return stripped;
  const box = document.createElement('div');
  box.innerHTML = stripped;
  box.querySelectorAll('[class],[lang],[style]').forEach((el) => {
    el.removeAttribute('class');
    el.removeAttribute('lang');
    const style = el.getAttribute('style') ?? '';
    const kept = style
      .split(';')
      .map((rule) => rule.trim())
      .filter((rule) => rule && !/^mso-/i.test(rule) && !/^mso-/i.test(rule.split(':')[0] ?? ''))
      .join('; ');
    if (kept) el.setAttribute('style', kept);
    else el.removeAttribute('style');
  });
  /* word leaves empty paragraphs everywhere, three deep sometimes */
  box.querySelectorAll('p').forEach((p) => {
    if (!p.textContent?.trim() && !p.querySelector('img')) p.remove();
  });
  return box.innerHTML.trim();
}
