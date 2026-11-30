import {
  Backpack,
  Books,
  DeviceMobile,
  Diamond,
  Drop,
  Eyeglasses,
  Headphones,
  Key,
  Laptop,
  Package,
  TShirt,
  Wallet,
} from "@phosphor-icons/react/ssr";
import type { IconProps } from "@phosphor-icons/react";

const MAP = {
  phone: DeviceMobile,
  laptop: Laptop,
  headphones: Headphones,
  keys: Key,
  wallet: Wallet,
  bag: Backpack,
  bottle: Drop,
  clothing: TShirt,
  books: Books,
  glasses: Eyeglasses,
  jewelry: Diamond,
  other: Package,
} as const;

export function CategoryIcon({ category, ...props }: { category: string } & IconProps) {
  const Icon = MAP[category as keyof typeof MAP] ?? Package;
  return <Icon aria-hidden {...props} />;
}
