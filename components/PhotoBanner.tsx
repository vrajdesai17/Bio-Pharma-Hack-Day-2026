import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";

// A rounded photo header with a teal gradient so white text on top stays readable.
// Photos are statically imported, so Next knows their size (no layout shift) and can show a
// blurred placeholder while the optimized image loads.
export function PhotoBanner({
  image,
  alt,
  children,
  className = "h-56 sm:h-64",
  priority = false,
}: {
  image: StaticImageData;
  alt: string;
  children?: ReactNode;
  className?: string;
  priority?: boolean;
}) {
  return (
    <div className={`relative overflow-hidden rounded-3xl shadow-lg shadow-teal-900/10 ${className}`}>
      <Image
        src={image}
        alt={alt}
        fill
        priority={priority}
        placeholder="blur"
        sizes="(min-width: 768px) 768px, 100vw"
        className="object-cover transition-transform duration-700 hover:scale-105 motion-reduce:transition-none"
      />
      {children && (
        <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-teal-950/85 via-teal-950/35 to-transparent p-6 text-white">
          {children}
        </div>
      )}
    </div>
  );
}
