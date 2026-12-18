export type TourCategory =
  | "domestic"
  | "international"
  | "luxury"
  | "honeymoon"
  | "family"
  | "adventure"
  | "group";

export interface Destination {
  slug: string;
  name: string;
  country: string;
  region: "domestic" | "international";
  image: string;
  tagline: string;
  packageCount: number;
}

export interface TourPackage {
  slug: string;
  title: string;
  destinationSlug: string;
  destinationName: string;
  country: string;
  category: TourCategory;
  image: string;
  durationDays: number;
  durationNights: number;
  priceFromInr: number;
  rating: number;
  reviewCount: number;
  highlights: string[];
  featured?: boolean;
  bestseller?: boolean;
}
