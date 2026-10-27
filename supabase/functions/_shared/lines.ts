// Cart-line rules shared by priceCart and quote-cart. Deno-free so it can be
// unit-tested under node.

/** A product with colours needs one of them; a product without takes none. */
export function variantIsValid(variants: unknown, variant: string | null | undefined): boolean {
  const list = Array.isArray(variants) ? variants : [];
  if (list.length === 0) return variant == null || variant === '';
  return typeof variant === 'string' && list.includes(variant);
}
