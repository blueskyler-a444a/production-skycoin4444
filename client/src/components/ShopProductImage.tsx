import { useState } from "react";

export const SHOP_IMAGE_PLACEHOLDER = "/shop/placeholder.svg";

export function ShopProductImage({
  src,
  alt,
  className,
  width,
  height,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  width?: number;
  height?: number;
}) {
  const [failed, setFailed] = useState(false);
  const resolved = !src || failed ? SHOP_IMAGE_PLACEHOLDER : src;
  return (
    <img
      src={resolved}
      alt={alt}
      width={width}
      height={height}
      loading="lazy"
      className={className}
      onError={() => setFailed(true)}
    />
  );
}
