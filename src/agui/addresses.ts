/** Which addresses from a document reach the page. Everything else (javascript:, data:, another host written as //host) is dropped. */

/** A browser leaves tabs and line breaks out of an address, so "/<tab>/host" would be another host: no control characters at all. */
// oxlint-disable-next-line no-control-regex
const clean = (h: unknown): h is string => typeof h === "string" && !/[\u0000-\u001f\u007f]/.test(h);
/** A link: https, mailto, tel, a path of this site or a #section. */
export const safeHref = (h: unknown) => (clean(h) && /^(https:|mailto:|tel:|\/(?![\\/])|#)/.test(h) ? h : undefined);
/** A picture: https, or a path of this site such as /photo.jpg. */
export const safePicture = (h: unknown) => (clean(h) && /^(https:\/\/|\/(?![\\/]))/.test(h) ? h : undefined);
