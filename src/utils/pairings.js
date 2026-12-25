const DRINK_CATEGORY_IDS = new Set([
  'cat-hot-beverages',
  'cat-cold-drink',
  'cat-coffee-hot',
  'cat-cold-coffee',
  'cat-mojitos',
  'cat-dessert-shake',
]);

const DRINK_CATEGORY_RE =
  /\b(beverage|beverages|drink|drinks|tea|chai|coffee|mojito|mojitos|shake|shakes|smoothie|soda|juice|cooler|mocktail|lassi)\b/i;

const FOOD_NAME_RE =
  /\b(burger|pizza|sandwich|fries|maggi|nachos|pasta|momos|momo|wrap|roll|toast|combo|meal|platter)\b/i;

const DRINK_NAME_RE =
  /\b(tea|chai|coffee|latte|cappuccino|espresso|mocha|mojito|shake|milkshake|smoothie|soda|coke|cola|pepsi|sprite|thums up|maaza|frooti|mirinda|fanta|limca|juice|lemonade|lassi|cooler|mocktail|iced|frappe)\b/i;

/**
 * Returns true if the menu item is a beverage/drinking item rather than an eating item.
 */
export function isDrinkItem(item, category) {
  const catId = (category?.id || item?.category_id || '').trim().toLowerCase();
  const catName = (category?.name || '').trim();
  const itemName = (item?.name || '').trim();

  if (DRINK_CATEGORY_IDS.has(catId) || DRINK_CATEGORY_RE.test(catName)) {
    return !FOOD_NAME_RE.test(itemName);
  }

  if (FOOD_NAME_RE.test(itemName)) {
    return false;
  }

  return DRINK_NAME_RE.test(itemName);
}

function pickDiverseItems(candidates, limit) {
  const sorted = [...candidates].sort((a, b) => {
    const scoreA = (a.is_bestseller ? 2 : 0) + (a.is_special ? 1 : 0);
    const scoreB = (b.is_bestseller ? 2 : 0) + (b.is_special ? 1 : 0);
    return scoreB - scoreA;
  });

  const picked = [];
  const seenCategories = new Set();

  for (const candidate of sorted) {
    if (picked.length >= limit) break;
    if (!seenCategories.has(candidate.category_id)) {
      picked.push(candidate);
      seenCategories.add(candidate.category_id);
    }
  }

  if (picked.length < limit) {
    const pickedIds = new Set(picked.map((p) => p.id));
    for (const candidate of sorted) {
      if (picked.length >= limit) break;
      if (!pickedIds.has(candidate.id)) {
        picked.push(candidate);
        pickedIds.add(candidate.id);
      }
    }
  }

  return picked;
}

/**
 * Picks up to `limit` pairing suggestions: drinking items when viewing an eating item,
 * and eating items when viewing a drinking item.
 */
export function selectPairingItems(currentItem, allItems, categoryById, limit = 4) {
  if (!currentItem) return [];

  const currentCat = categoryById?.get(currentItem.category_id);
  const currentIsDrink = isDrinkItem(currentItem, currentCat);

  const otherAvailable = allItems.filter(
    (other) =>
      other.id !== currentItem.id &&
      other.category_id !== currentItem.category_id &&
      other.is_available
  );

  const oppositePool = otherAvailable.filter((other) => {
    const otherCat = categoryById?.get(other.category_id);
    return isDrinkItem(other, otherCat) !== currentIsDrink;
  });

  const pool = oppositePool.length > 0 ? oppositePool : otherAvailable;
  return pickDiverseItems(pool, limit);
}
