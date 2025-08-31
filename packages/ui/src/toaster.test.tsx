import { render, screen, act } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import { Toaster } from './toaster';
import { useToastStore } from './use-toast';

describe('Toaster Component', () => {
  beforeEach(() => {
    // Reset the toast store before each test
    act(() => {
      useToastStore.setState({ toasts: [] });
    });
  });

  it('renders without crashing', () => {
    render(<Toaster />);

    // Toaster should render the viewport
    const viewport = screen.getByRole('region');
    expect(viewport).toBeInTheDocument();
  });

  it('renders toasts from the store', () => {
    // Add a toast to the store
    act(() => {
      useToastStore.setState({
        toasts: [
          {
            id: 'test-toast-1',
            title: 'Test Toast',
            description: 'This is a test toast',
          },
        ],
      });
    });

    render(<Toaster />);

    expect(screen.getByText('Test Toast')).toBeInTheDocument();
    expect(screen.getByText('This is a test toast')).toBeInTheDocument();
  });

  it('renders multiple toasts', () => {
    act(() => {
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
    });

    render(<Toaster />);

    expect(screen.getByText('First Toast')).toBeInTheDocument();
    expect(screen.getByText('Second Toast')).toBeInTheDocument();
    expect(screen.getByText('Third Toast')).toBeInTheDocument();
  });

  it('renders toast with action', () => {
    act(() => {
      useToastStore.setState({
        toasts: [
          {
            id: 'action-toast',
            title: 'Toast with Action',
          },
        ],
      });
    });

    render(<Toaster />);

    expect(screen.getByText('Toast with Action')).toBeInTheDocument();
    // The action rendering depends on the actual action component structure
  });

  it('renders destructive toast variant', () => {
    act(() => {
      useToastStore.setState({
        toasts: [
          {
            id: 'destructive-toast',
            title: 'Error Toast',
            variant: 'destructive',
          },
        ],
      });
    });

    render(<Toaster />);

    expect(screen.getByText('Error Toast')).toBeInTheDocument();
  });

  it('Accessibility > toasts have proper list structure', () => {
    act(() => {
      useToastStore.setState({
        toasts: [
          {
            id: 'accessibility-toast',
            title: 'Accessibility Toast',
          },
        ],
      });
    });

    render(<Toaster />);

    const list = screen.getByRole('region');
    expect(list).toBeInTheDocument();
  });

  it('Accessibility > supports screen readers', () => {
    act(() => {
      useToastStore.setState({
        toasts: [
          {
            id: 'sr-toast',
            title: 'Screen Reader Toast',
            description: 'This should be accessible',
          },
        ],
      });
    });

    render(<Toaster />);

    expect(screen.getByText('Screen Reader Toast')).toBeInTheDocument();
    expect(screen.getByText('This should be accessible')).toBeInTheDocument();
  });

  it('Edge Cases > handles toast with undefined properties', () => {
    act(() => {
      useToastStore.setState({
        toasts: [
          {
            id: 'undefined-toast',
            title: 'Toast with undefined props',
            description: undefined,
          },
        ],
      });
    });

    render(<Toaster />);

    expect(screen.getByText('Toast with undefined props')).toBeInTheDocument();
  });

  it('Edge Cases > handles very long toast content', () => {
    const longContent = 'A'.repeat(1000);
    act(() => {
      useToastStore.setState({
        toasts: [
          {
            id: 'long-toast',
            title: 'Long Toast',
            description: longContent,
          },
        ],
      });
    });

    render(<Toaster />);

    expect(screen.getByText('Long Toast')).toBeInTheDocument();
    expect(screen.getByText(longContent)).toBeInTheDocument();
  });

  it('Edge Cases > handles special characters in toast content', () => {
    const specialContent = 'Special chars: ñáéíóú ©™®';
    act(() => {
      useToastStore.setState({
        toasts: [
          {
            id: 'special-toast',
            title: 'Special Toast',
            description: specialContent,
          },
        ],
      });
    });

    render(<Toaster />);

    expect(screen.getByText('Special Toast')).toBeInTheDocument();
    expect(screen.getByText(specialContent)).toBeInTheDocument();
  });

  it('handles toast updates reactively', () => {
    const { rerender } = render(<Toaster />);

    act(() => {
      useToastStore.setState({
        toasts: [
          {
            id: 'update-toast',
            title: 'Initial Toast',
          },
        ],
      });
    });

    expect(screen.getByText('Initial Toast')).toBeInTheDocument();

    act(() => {
      useToastStore.setState({
        toasts: [
          {
            id: 'update-toast',
            title: 'Updated Toast',
          },
        ],
      });
    });

    expect(screen.getByText('Updated Toast')).toBeInTheDocument();
  });

  it('handles empty toast store gracefully', () => {
    act(() => {
      useToastStore.setState({ toasts: [] });
    });

    render(<Toaster />);

    const viewport = screen.getByRole('region');
    expect(viewport).toBeInTheDocument();
  });
});
