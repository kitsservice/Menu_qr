import { useState } from 'react';
import { ArrowLeft, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { uploadMenuImage } from '../services/menuService';

const MODAL_INPUT_CLASS =
  'w-full rounded-xl border border-stone-200 bg-stone-50/70 px-3.5 py-2.5 text-sm text-stone-900 placeholder-stone-400 outline-none transition focus:border-[#B85028] focus:bg-white focus:ring-2 focus:ring-[#B85028]/15';

export default function AdminItemModal({
  item,
  categories,
  currency,
  onClose,
  onSave,
}) {
  const isEditing = Boolean(item?.id);

  const [name, setName] = useState(item?.name || '');
  const [categoryId, setCategoryId] = useState(
    item?.category_id || categories[0]?.id || ''
  );
  const [price, setPrice] = useState(item?.price ?? '');
  const [description, setDescription] = useState(item?.description || '');
  const [imageUrl, setImageUrl] = useState(item?.image_url || '');
  const [imageAspect, setImageAspect] = useState(item?.image_aspect || '');
  const [imageFit, setImageFit] = useState(item?.image_fit || 'cover');
  const [isVeg, setIsVeg] = useState(item?.is_veg ?? true);
  const [isAvailable, setIsAvailable] = useState(item?.is_available ?? true);
  const [isSpecial, setIsSpecial] = useState(item?.is_special ?? false);
  const [isBestseller, setIsBestseller] = useState(item?.is_bestseller ?? false);
  const [variants, setVariants] = useState(item?.variants || []);
  const [addons, setAddons] = useState(item?.addons || []);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleImageFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErrorMsg('');
    try {
      const url = await uploadMenuImage(file);
      setImageUrl(url);
    } catch (err) {
      setErrorMsg(err?.message || 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const updateOptionRow = (setter, idx, key, val, numericKey) =>
    setter((prev) =>
      prev.map((row, i) =>
        i === idx
          ? { ...row, [key]: key === numericKey ? Number(val || 0) : val }
          : row
      )
    );

  const removeOptionRow = (setter, idx) =>
    setter((prev) => prev.filter((_, i) => i !== idx));

  const addVariantRow = () =>
    setVariants((prev) => [...prev, { name: '', priceDelta: 0 }]);

  const addAddonRow = () =>
    setAddons((prev) => [...prev, { name: '', price: 0 }]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Item name is required.');
      return;
    }
    if (!categoryId) {
      setErrorMsg('Please create or select a category first.');
      return;
    }
    if (price === '' || Number(price) < 0) {
      setErrorMsg('Please enter a valid price.');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    try {
      await onSave({
        ...(item || {}),
        category_id: categoryId,
        name: name.trim(),
        description: description.trim(),
        price: Number(price),
        image_url: imageUrl.trim(),
        image_aspect: imageAspect,
        image_fit: imageFit,
        is_veg: isVeg,
        is_available: isAvailable,
        is_special: isSpecial,
        is_bestseller: isBestseller,
        variants: variants.filter((v) => v.name.trim()),
        addons: addons.filter((a) => a.name.trim()),
        sort_order: item?.sort_order ?? 10,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to save menu item.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/50 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-stone-200 bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-stone-100 px-4 py-3.5 sm:gap-3 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 hover:text-stone-900"
              aria-label="Back to menu items"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold tracking-tight text-stone-900 sm:text-base">
                {isEditing ? 'Edit Menu Item' : 'Add Menu Item'}
              </h3>
              <p className="hidden text-xs text-stone-500 sm:block">
                Changes appear immediately on customer QR menus.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-stone-400 transition hover:bg-stone-100 hover:text-stone-700"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto bg-[#F7F6F3]/70 p-4 sm:p-6">
            {/* Name & Price */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                  Item Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Iced Caramel Latte"
                  className={MODAL_INPUT_CLASS}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                  Price ({currency}) *
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="240"
                  className={MODAL_INPUT_CLASS}
                />
              </div>
            </div>

            {/* Category */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                Category *
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className={MODAL_INPUT_CLASS}
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Description */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                Description
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short appetizing description..."
                className={`${MODAL_INPUT_CLASS} resize-none`}
              />
            </div>

            {/* Photo Upload / URL */}
            <div className="rounded-2xl border border-stone-200 bg-white p-4">
              <label className="mb-2 block text-xs font-semibold text-stone-700">
                Item Photo
              </label>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                {imageUrl && (
                  <img
                    src={imageUrl}
                    alt="Preview"
                    className={`h-16 w-16 shrink-0 rounded-xl ring-1 ring-stone-200 ${
                      imageFit === 'contain'
                        ? 'bg-[#E6E7E9] object-contain p-1'
                        : 'bg-stone-100 object-cover'
                    }`}
                  />
                )}
                <div className="flex-1 space-y-2">
                  <input
                    type="text"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="Paste image URL or upload a photo"
                    className="w-full rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 text-xs text-stone-900 placeholder-stone-400 outline-none focus:border-[#B85028] focus:bg-white"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-50">
                      <ImagePlus className="h-3.5 w-3.5 text-[#B85028]" />
                      {uploading ? 'Uploading...' : 'Upload Photo'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageFile}
                        disabled={uploading}
                        className="hidden"
                      />
                    </label>
                    {imageUrl && (
                      <button
                        type="button"
                        onClick={() => setImageUrl('')}
                        className="text-xs font-semibold text-stone-500 hover:text-rose-600"
                      >
                        Remove photo
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-3 grid gap-2.5 border-t border-stone-100 pt-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-stone-600">
                    Card Photo Size / Ratio
                  </label>
                  <select
                    value={imageAspect}
                    onChange={(e) => setImageAspect(e.target.value)}
                    className="w-full rounded-lg border border-stone-200 bg-stone-50/70 px-2.5 py-1.5 text-xs text-stone-800 outline-none focus:border-[#B85028] focus:bg-white"
                  >
                    <option value="">Auto (Smart by Category)</option>
                    <option value="2/3">Tall Portrait (2:3 — Bottles / Shakes)</option>
                    <option value="4/5">Portrait (4:5 — Coffee / Drinks)</option>
                    <option value="3/2">Landscape (3:2 — Wide Cans / Plates)</option>
                    <option value="4/3">Standard Landscape (4:3)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-stone-600">
                    Photo Framing
                  </label>
                  <select
                    value={imageFit}
                    onChange={(e) => setImageFit(e.target.value)}
                    className="w-full rounded-lg border border-stone-200 bg-stone-50/70 px-2.5 py-1.5 text-xs text-stone-800 outline-none focus:border-[#B85028] focus:bg-white"
                  >
                    <option value="cover">Fill Card Cleanly (Cover)</option>
                    <option value="contain">Fit Whole Image (Contain)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Status Toggles */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[
                { label: 'Vegetarian', checked: isVeg, set: setIsVeg },
                { label: 'In Stock Today', checked: isAvailable, set: setIsAvailable },
                { label: "Today's Special", checked: isSpecial, set: setIsSpecial },
                { label: 'Bestseller', checked: isBestseller, set: setIsBestseller },
              ].map((toggle) => (
                <label
                  key={toggle.label}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                    toggle.checked
                      ? 'border-[#B85028] bg-[#FDF3EE] text-[#9F421E]'
                      : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={toggle.checked}
                    onChange={(e) => toggle.set(e.target.checked)}
                    className="accent-[#B85028]"
                  />
                  {toggle.label}
                </label>
              ))}
            </div>

            {/* Variants Builder */}
            <div className="rounded-2xl border border-stone-200 bg-white p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-800">
                  Size / Temperature Options
                </span>
                <button
                  type="button"
                  onClick={addVariantRow}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#B85028] hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Option
                </button>
              </div>
              {variants.length === 0 ? (
                <p className="text-[11px] text-stone-400">
                  e.g. Regular (+0), Large (+50), Hot (+0), Iced (+20)
                </p>
              ) : (
                <div className="space-y-2">
                  {variants.map((v, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={v.name}
                        onChange={(e) =>
                          updateOptionRow(setVariants, idx, 'name', e.target.value, 'priceDelta')
                        }
                        placeholder="Option name (e.g. Large)"
                        className="min-w-0 flex-1 rounded-lg border border-stone-200 bg-stone-50/70 px-2.5 py-1.5 text-xs outline-none focus:border-[#B85028] focus:bg-white"
                      />
                      <input
                        type="number"
                        value={v.priceDelta}
                        onChange={(e) =>
                          updateOptionRow(setVariants, idx, 'priceDelta', e.target.value, 'priceDelta')
                        }
                        placeholder="+0"
                        className="w-20 shrink-0 rounded-lg border border-stone-200 bg-stone-50/70 px-2.5 py-1.5 text-xs outline-none focus:border-[#B85028] focus:bg-white sm:w-24"
                      />
                      <button
                        type="button"
                        onClick={() => removeOptionRow(setVariants, idx)}
                        className="p-1 text-stone-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add-ons Builder */}
            <div className="rounded-2xl border border-stone-200 bg-white p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-800">
                  Add-ons / Extras
                </span>
                <button
                  type="button"
                  onClick={addAddonRow}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#B85028] hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Extra
                </button>
              </div>
              {addons.length === 0 ? (
                <p className="text-[11px] text-stone-400">
                  e.g. Extra Cheese (+40), Oat Milk (+55)
                </p>
              ) : (
                <div className="space-y-2">
                  {addons.map((a, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={a.name}
                        onChange={(e) =>
                          updateOptionRow(setAddons, idx, 'name', e.target.value, 'price')
                        }
                        placeholder="Add-on name (e.g. Extra Cheese)"
                        className="min-w-0 flex-1 rounded-lg border border-stone-200 bg-stone-50/70 px-2.5 py-1.5 text-xs outline-none focus:border-[#B85028] focus:bg-white"
                      />
                      <input
                        type="number"
                        value={a.price}
                        onChange={(e) =>
                          updateOptionRow(setAddons, idx, 'price', e.target.value, 'price')
                        }
                        placeholder="50"
                        className="w-20 shrink-0 rounded-lg border border-stone-200 bg-stone-50/70 px-2.5 py-1.5 text-xs outline-none focus:border-[#B85028] focus:bg-white sm:w-24"
                      />
                      <button
                        type="button"
                        onClick={() => removeOptionRow(setAddons, idx)}
                        className="p-1 text-stone-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {errorMsg && (
              <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                {errorMsg}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-stone-100 bg-white px-4 py-3.5 sm:px-6 sm:py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="rounded-xl bg-[#B85028] px-5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#9F421E] disabled:opacity-60"
            >
              {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Add to Menu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
