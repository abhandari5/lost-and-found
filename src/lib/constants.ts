export const CATEGORIES = [
  { id: "phone", label: "Phone" },
  { id: "laptop", label: "Laptop or tablet" },
  { id: "headphones", label: "Headphones or earbuds" },
  { id: "keys", label: "Keys" },
  { id: "wallet", label: "Wallet or ID card" },
  { id: "bag", label: "Bag or backpack" },
  { id: "bottle", label: "Water bottle" },
  { id: "clothing", label: "Clothing" },
  { id: "books", label: "Books or notes" },
  { id: "glasses", label: "Glasses" },
  { id: "jewelry", label: "Jewelry or watch" },
  { id: "other", label: "Something else" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export function categoryLabel(id: string) {
  return CATEGORIES.find((c) => c.id === id)?.label ?? "Something else";
}

// TWU Denton campus areas. Edit this list to match the places students actually use.
export const LOCATIONS = [
  "Blagg-Huey Library",
  "Student Union",
  "Ann Stuart Science Complex",
  "Multipurpose Classroom Building",
  "Classroom/Faculty Office Building",
  "Old Main",
  "Jones Hall",
  "Hubbard Hall",
  "Pioneer Hall",
  "Fitness & Recreation Center",
  "Guinn Hall",
  "Stark Hall",
  "Parking lot or garage",
  "Shuttle or bus stop",
  "Outdoors on campus",
  "Not sure",
] as const;

// Places a finder can leave an item. Confirm hours with each office before launch.
export const DESKS = [
  "Student Union information desk",
  "Blagg-Huey Library front desk",
  "Campus police front desk",
] as const;

export const CAMPUS_EMAIL_DOMAIN = (process.env.NEXT_PUBLIC_CAMPUS_EMAIL_DOMAIN ?? "").trim().toLowerCase();
