import Image from "next/image";

const ASSETS = {
  mark: { src: "/brand/wealthos-mark.png", width: 671, height: 371 },
  lockup: { src: "/brand/wealthos-logo.png", width: 1023, height: 581 },
} as const;

type BrandLogoProps = {
  variant?: keyof typeof ASSETS;
  className?: string;
  priority?: boolean;
  alt?: string;
};

/** Official WEALTHOS logo artwork, scaled proportionally so it never distorts. */
export function BrandLogo({
  variant = "mark",
  className,
  priority = false,
  alt = "WEALTHOS",
}: BrandLogoProps) {
  const asset = ASSETS[variant];
  return (
    <Image
      src={asset.src}
      alt={alt}
      width={asset.width}
      height={asset.height}
      priority={priority}
      className={className}
    />
  );
}
