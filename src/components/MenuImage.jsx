import { memo } from 'react';

const CONTAIN_MASK_CLASS =
  'object-contain [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]';

const MenuImage = memo(function MenuImage({
  src,
  alt,
  fit = 'cover',
  position = 'center',
  lazy = true,
  className = '',
  imgClassName = '',
  containPaddingClass = '',
  onImageLoad,
}) {
  const isContain = fit === 'contain';
  const handleLoad = onImageLoad
    ? (e) => {
        const { naturalWidth, naturalHeight } = e.currentTarget;
        if (naturalWidth && naturalHeight) {
          onImageLoad({ naturalWidth, naturalHeight });
        }
      }
    : undefined;

  if (isContain) {
    return (
      <div className={`relative overflow-hidden bg-[#E6E7E9] ${className}`}>
        <img
          src={src}
          alt=""
          aria-hidden="true"
          loading={lazy ? 'lazy' : undefined}
          decoding="async"
          className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-55 blur-xl"
        />
        <img
          src={src}
          alt={alt}
          loading={lazy ? 'lazy' : undefined}
          decoding="async"
          onLoad={handleLoad}
          style={{ objectPosition: position || 'center' }}
          className={`relative z-[1] h-full w-full ${CONTAIN_MASK_CLASS} ${containPaddingClass} ${imgClassName}`}
        />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#F3EFE6] ${className}`}>
      <img
        src={src}
        alt={alt}
        loading={lazy ? 'lazy' : undefined}
        decoding="async"
        onLoad={handleLoad}
        style={{ objectPosition: position || 'center' }}
        className={`h-full w-full object-cover ${imgClassName}`}
      />
    </div>
  );
});

export default MenuImage;