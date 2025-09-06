// Export enums from the generated enums file
export * from './generated/enums.js';

// Base entity types
export interface BaseEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
}

// API response types
export interface ApiResponse<T = unknown> {
  data: T;
  success: boolean;
  message?: string;
}

// User types
export interface User extends BaseEntity {
  email: string;
  name: string;
}

// Dropzone types
export interface Dropzone {
  id: string;
  name: string;
  description: string | null;
  country: string;
  region: string | null;
  city: string | null;
  latitude: number;
  longitude: number;
  currency: string;
  priceTandem: number | null;
  priceAff: number | null;
  website: string | null;
  phone: string | null;
  email: string | null;
  altitudeMeters: number | null;
  aircraft: any; // JSON
  facilities: any; // JSON
  isYearRound: boolean;
  indoorTunnel: boolean;
  hasAff: boolean;
  rating: number | null;
  openingMonths: any; // JSON
  logoUrl: string | null;
  photos: any; // JSON
  hasAccommodation: boolean;
  hasRestaurant: boolean;
  hasEquipmentRental: boolean;
  createdAt: Date;
  updatedAt: Date;
}
