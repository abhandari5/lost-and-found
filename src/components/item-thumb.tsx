import Image from "next/image";
import { CategoryIcon } from "./category-icon";
import { categoryLabel } from "@/lib/constants";

export function ItemThumb({
  src,
  title,
  category,
  className = "",
  sizes = "(min-width: 768px) 25vw, 50vw",
  priority = false,
}: {
  src: string | null;
  title: string;
  category: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  if (src) {
    return (
      <div className={`relative overflow-hidden bg-sunken ${className}`}>
        <Image src={src} alt={`Photo of ${title}`} fill sizes={sizes} priority={priority} className="object-cover" />
      </div>
    );
  }
  return (
    <div
      className={`relative grid place-items-center overflow-hidden bg-sunken text-muted ${className}`}
      role="img"
      aria-label={`No photo. ${categoryLabel(category)}`}
    >
      <CategoryIcon category={category} size={40} weight="light" />
    </div>
  );
}
