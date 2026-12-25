/**
 * Determines whether a category image should use `contain` framing so logos,
 * wordmarks (such as Combo cards), or wide banners remain fully visible.
 */
export function shouldContainCategoryImage(category, naturalRatio = null) {
  if (!category?.image_url) return false;
  if (category.image_fit === 'contain') return true;
  if (category.image_fit === 'cover') return false;

  const nameLower = (category.name || '').trim().toLowerCase();
  if (nameLower.includes('combo')) return true;

  return naturalRatio != null && naturalRatio > 1.65;
}
