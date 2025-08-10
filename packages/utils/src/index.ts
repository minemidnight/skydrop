// Date utilities
export const formatDate = (date: Date): string => {
  const datePart = date.toISOString().split('T')[0];
  if (!datePart) {
    throw new Error('Invalid date format');
  }
  return datePart;
};

// Async utilities
export const sleep = (ms: number): Promise<void> => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

// String utilities
export const slugify = (text: string): string => {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};
