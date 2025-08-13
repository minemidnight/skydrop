import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import MapLeafletDynamic from '../MapLeafletDynamic';

// Mock Next.js dynamic import
vi.mock('next/dynamic', () => ({
  default: (importFn: () => Promise<any>, options: any) => {
    // Return the loading component for SSR test
    if (options && options.loading) {
      return options.loading;
    }
    // For client-side, return a mock component
    return () => <div data-testid="dynamic-map">Dynamic Map Component</div>;
  },
}));

describe('MapLeafletDynamic', () => {
  it('should render loading component during SSR', () => {
    render(<MapLeafletDynamic />);

    // Should show loading state
    expect(screen.getByText('Loading map...')).toBeInTheDocument();
  });

  it('should have correct loading component styling', () => {
    render(<MapLeafletDynamic />);

    const loadingElements = screen.getAllByText('Loading map...');
    const loadingDiv = loadingElements[0].parentElement;
    expect(loadingDiv).toHaveClass('h-[480px]', 'w-full', 'bg-gray-100');
  });
});
