import { memo } from 'react';

const VegBadge = memo(function VegBadge({ isVeg }) {
  return (
    <span
      title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border ${
        isVeg ? 'border-emerald-700' : 'border-rose-700'
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          isVeg ? 'bg-emerald-600' : 'bg-rose-600'
        }`}
      />
    </span>
  );
});

export default VegBadge;