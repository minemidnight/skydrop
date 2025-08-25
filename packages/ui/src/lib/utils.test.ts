import { describe, it, expect } from 'vitest';
import { cn } from './utils';

describe('cn utility function', () => {
  it('should merge class names correctly', () => {
    const result = cn('px-4', 'py-2', 'bg-blue-500');
    expect(result).toBe('px-4 py-2 bg-blue-500');
  });

  it('should handle conditional classes', () => {
    const isActive = true;
    const result = cn('base-class', isActive && 'active-class');
    expect(result).toBe('base-class active-class');
  });

  it('should handle false conditional classes', () => {
    const isActive = false;
    const result = cn('base-class', isActive && 'active-class');
    expect(result).toBe('base-class');
  });

  it('should merge conflicting Tailwind classes correctly', () => {
    // twMerge should resolve conflicts by keeping the last one
    const result = cn('px-4', 'px-6');
    expect(result).toBe('px-6');
  });

  it('should handle arrays of classes', () => {
    const result = cn(['px-4', 'py-2'], 'bg-blue-500');
    expect(result).toBe('px-4 py-2 bg-blue-500');
  });

  it('should handle objects with conditional classes', () => {
    const result = cn({
      'px-4': true,
      'py-2': true,
      'bg-red-500': false,
      'bg-blue-500': true,
    });
    expect(result).toBe('px-4 py-2 bg-blue-500');
  });

  it('should handle empty input', () => {
    const result = cn();
    expect(result).toBe('');
  });

  it('should handle null and undefined values', () => {
    const result = cn('px-4', null, undefined, 'py-2');
    expect(result).toBe('px-4 py-2');
  });

  it('should handle complex Tailwind class conflicts', () => {
    // Test that twMerge properly handles Tailwind CSS conflicts
    const result = cn('bg-red-500 bg-blue-500 p-4 p-6 text-sm text-lg');
    expect(result).toBe('bg-blue-500 p-6 text-lg');
  });

  it('should handle mixed input types', () => {
    const result = cn(
      'base',
      ['array-class'],
      { 'object-class': true, 'false-class': false },
      'string-class',
      null,
      undefined
    );
    expect(result).toBe('base array-class object-class string-class');
  });

  it('should preserve non-conflicting classes', () => {
    const result = cn('flex items-center justify-between px-4 py-2');
    expect(result).toBe('flex items-center justify-between px-4 py-2');
  });

  it('should handle responsive classes correctly', () => {
    const result = cn('text-sm md:text-base lg:text-lg');
    expect(result).toBe('text-sm md:text-base lg:text-lg');
  });

  it('should handle hover and focus states', () => {
    const result = cn('bg-blue-500 hover:bg-blue-600 focus:bg-blue-700');
    expect(result).toBe('bg-blue-500 hover:bg-blue-600 focus:bg-blue-700');
  });

  it('should handle dark mode classes', () => {
    const result = cn('bg-white dark:bg-gray-900 text-black dark:text-white');
    expect(result).toBe('bg-white dark:bg-gray-900 text-black dark:text-white');
  });

  it('should resolve conflicts in responsive variants', () => {
    const result = cn('p-4 md:p-6 md:p-8');
    expect(result).toBe('p-4 md:p-8');
  });

  it('should handle arbitrary values', () => {
    const result = cn('bg-[#1da1f2]', 'p-[10px]');
    expect(result).toBe('bg-[#1da1f2] p-[10px]');
  });

  it('should handle component variants pattern', () => {
    // Test different variant combinations
    const primaryResult = cn(
      'button-base',
      {
        'bg-blue-500 text-white': true,
        'bg-gray-500 text-white': false,
      },
      {
        'px-4 py-2 text-sm': false,
        'px-6 py-3 text-base': false,
        'px-8 py-4 text-lg': true,
      }
    );
    expect(primaryResult).toBe(
      'button-base bg-blue-500 text-white px-8 py-4 text-lg'
    );

    const secondaryResult = cn(
      'button-base',
      {
        'bg-blue-500 text-white': false,
        'bg-gray-500 text-white': true,
      },
      {
        'px-4 py-2 text-sm': true,
        'px-6 py-3 text-base': false,
        'px-8 py-4 text-lg': false,
      }
    );
    expect(secondaryResult).toBe(
      'button-base bg-gray-500 text-white px-4 py-2 text-sm'
    );
  });
});
