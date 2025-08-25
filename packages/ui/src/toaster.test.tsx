import { render, screen } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import * as React from 'react';
import { Toaster } from './toaster';
import { useToastStore } from './use-toast';

describe('Toaster Component', () => {
  beforeEach(() => {
    // Reset the toast store before each test
    useToastStore.setState({ toasts: [] });
  });

  it('renders without crashing', () => {
    render(<Toaster />);

    // Toaster should render the viewport
    const viewport = screen.getByRole('region');
    expect(viewport).toBeInTheDocument();
  });

  it('renders toasts from the store', () => {
    // Add a toast to the store
    useToastStore.setState({
      toasts: [
        {
          id: 'test-toast-1',
          title: 'Test Toast',
          description: 'This is a test toast',
        },
      ],
    });

    render(<Toaster />);

    expect(screen.getByText('Test Toast')).toBeInTheDocument();
    expect(screen.getByText('This is a test toast')).toBeInTheDocument();
  });

  it('renders multiple toasts', () => {
    useToastStore.setState({
      toasts: [
        {
          id: 'toast-1',
          title: 'First Toast',
        },
        {
          id: 'toast-2',
          title: 'Second Toast',
        },
        {
          id: 'toast-3',
          title: 'Third Toast',
        },
      ],
    });

    render(<Toaster />);

    expect(screen.getByText('First Toast')).toBeInTheDocument();
    expect(screen.getByText('Second Toast')).toBeInTheDocument();
    expect(screen.getByText('Third Toast')).toBeInTheDocument();
  });

  it('renders toast with action', () => {
    useToastStore.setState({
      toasts: [
        {
          id: 'action-toast',
          title: 'Toast with Action',
          action: { altText: 'Undo action' },
        },
      ],
    });

    render(<Toaster />);

    expect(screen.getByText('Toast with Action')).toBeInTheDocument();
    // The action rendering depends on the actual action component structure
  });

  it('renders destructive toast variant', () => {
    useToastStore.setState({
      toasts: [
        {
          id: 'error-toast',
          title: 'Error Toast',
          variant: 'destructive',
        },
      ],
    });

    render(<Toaster />);

    const toast = screen.getByText('Error Toast').closest('[data-state]');
    expect(toast).toHaveClass('destructive');
  });

  it('renders toast with close button', () => {
    useToastStore.setState({
      toasts: [
        {
          id: 'closable-toast',
          title: 'Closable Toast',
        },
      ],
    });

    render(<Toaster />);

    const closeButton = screen.getByRole('button', { name: /close/i });
    expect(closeButton).toBeInTheDocument();
  });

  it('handles empty toast list', () => {
    useToastStore.setState({ toasts: [] });

    render(<Toaster />);

    // Should still render the viewport but no toasts
    const viewport = screen.getByRole('region');
    expect(viewport).toBeInTheDocument();

    // No toast content should be present
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });

  it('renders toast with only title', () => {
    useToastStore.setState({
      toasts: [
        {
          id: 'title-only',
          title: 'Title Only Toast',
        },
      ],
    });

    render(<Toaster />);

    expect(screen.getByText('Title Only Toast')).toBeInTheDocument();
  });

  it('renders toast with only description', () => {
    useToastStore.setState({
      toasts: [
        {
          id: 'description-only',
          description: 'Description only toast',
        },
      ],
    });

    render(<Toaster />);

    expect(screen.getByText('Description only toast')).toBeInTheDocument();
  });

  it('renders toast with both title and description', () => {
    useToastStore.setState({
      toasts: [
        {
          id: 'complete-toast',
          title: 'Complete Toast',
          description: 'This toast has both title and description',
        },
      ],
    });

    render(<Toaster />);

    expect(screen.getByText('Complete Toast')).toBeInTheDocument();
    expect(
      screen.getByText('This toast has both title and description')
    ).toBeInTheDocument();
  });

  it('applies correct viewport classes', () => {
    render(<Toaster />);

    const viewport = screen.getByRole('region');
    expect(viewport).toHaveClass('fixed', 'top-0', 'z-[100]');
  });

  it('handles toast updates reactively', () => {
    const { rerender } = render(<Toaster />);

    // Initially no toasts
    expect(screen.queryByText('Dynamic Toast')).not.toBeInTheDocument();

    // Add a toast
    useToastStore.setState({
      toasts: [
        {
          id: 'dynamic-toast',
          title: 'Dynamic Toast',
        },
      ],
    });

    rerender(<Toaster />);

    expect(screen.getByText('Dynamic Toast')).toBeInTheDocument();

    // Remove the toast
    useToastStore.setState({ toasts: [] });

    rerender(<Toaster />);

    expect(screen.queryByText('Dynamic Toast')).not.toBeInTheDocument();
  });

  it('maintains toast order', () => {
    useToastStore.setState({
      toasts: [
        { id: 'first', title: 'First' },
        { id: 'second', title: 'Second' },
        { id: 'third', title: 'Third' },
      ],
    });

    render(<Toaster />);

    const toasts = screen.getAllByRole('listitem');
    expect(toasts).toHaveLength(3);

    // Check that toasts are rendered in the correct order
    expect(toasts[0]).toHaveTextContent('First');
    expect(toasts[1]).toHaveTextContent('Second');
    expect(toasts[2]).toHaveTextContent('Third');
  });

  describe('Accessibility', () => {
    it('has proper ARIA attributes', () => {
      render(<Toaster />);

      const viewport = screen.getByRole('region');
      expect(viewport).toHaveAttribute(
        'aria-label',
        expect.stringContaining('Notifications')
      );
    });

    it('toasts have proper list structure', () => {
      useToastStore.setState({
        toasts: [{ id: 'list-toast', title: 'List Toast' }],
      });

      render(<Toaster />);

      const toastList = screen.getByRole('list');
      expect(toastList).toBeInTheDocument();

      const toastItem = screen.getByRole('listitem');
      expect(toastItem).toBeInTheDocument();
    });

    it('supports screen readers', () => {
      useToastStore.setState({
        toasts: [
          {
            id: 'accessible-toast',
            title: 'Accessible Toast',
            description: 'This toast is accessible to screen readers',
          },
        ],
      });

      render(<Toaster />);

      // Toast content should be accessible
      expect(screen.getByText('Accessible Toast')).toBeInTheDocument();
      expect(
        screen.getByText('This toast is accessible to screen readers')
      ).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('handles toast with undefined properties', () => {
      useToastStore.setState({
        toasts: [
          {
            id: 'undefined-props',
            title: undefined,
            description: 'Only description',
          } as any,
        ],
      });

      render(<Toaster />);

      expect(screen.getByText('Only description')).toBeInTheDocument();
    });

    it('handles very long toast content', () => {
      const longTitle = 'A'.repeat(200);
      const longDescription = 'B'.repeat(500);

      useToastStore.setState({
        toasts: [
          {
            id: 'long-toast',
            title: longTitle,
            description: longDescription,
          },
        ],
      });

      render(<Toaster />);

      expect(screen.getByText(longTitle)).toBeInTheDocument();
      expect(screen.getByText(longDescription)).toBeInTheDocument();
    });

    it('handles special characters in toast content', () => {
      useToastStore.setState({
        toasts: [
          {
            id: 'special-chars',
            title: 'Special: <>&"\'',
            description: 'Content with émojis 🎉 and ñ characters',
          },
        ],
      });

      render(<Toaster />);

      expect(screen.getByText('Special: <>&"\'')).toBeInTheDocument();
      expect(
        screen.getByText('Content with émojis 🎉 and ñ characters')
      ).toBeInTheDocument();
    });
  });
});
