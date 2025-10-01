// Export enums from the generated enums file
export * from './generated/enums.js';
export * from './dropzone.js';
export * from './weather.js';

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

