import { useState } from "react";

export const SHOP_IMAGE_PLACEHOLDER = "/shop/placeholder.svg";

export function ShopProductImage({
  src,
  alt,
  className,
  width,
  height,
  loading = "lazy",
}: {
  src?: string | null;
  alt: string;
  className?: string;
  width?: number;
  height?: number;
  loading?: "lazy" | "eager";
}) {
  const [failed, setFailed] = useState(false);
  const resolved = !src || failed ? SHOP_IMAGE_PLACEHOLDER : src;
  return (
    <img
      src={resolved}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      className={className}
      onError={() => setFailed(true)}
    />
  );
}
