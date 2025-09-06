import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import {
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from './toast';

// Mock the toast store
vi.mock('../../use-toast', () => ({
  useToastStore: vi.fn(),
}));

describe('Toast Components', () => {
  describe('ToastProvider', () => {
    it('renders children correctly', () => {
      render(
        <ToastProvider>
          <div data-testid="toast-content">Toast content</div>
        </ToastProvider>
      );

      expect(screen.getByTestId('toast-content')).toBeInTheDocument();
    });

    it('applies custom duration', () => {
      render(
        <ToastProvider duration={5000}>
          <div data-testid="toast-content">Toast content</div>
        </ToastProvider>
      );

      expect(screen.getByTestId('toast-content')).toBeInTheDocument();
    });
  });

  describe('Toast', () => {
    it('renders with default variant', () => {
      render(
        <ToastProvider>
          <ToastViewport>
            <Toast data-testid="toast">
              <ToastTitle>Test Toast</ToastTitle>
            </Toast>
          </ToastViewport>
        </ToastProvider>
      );

      const toast = screen.getByTestId('toast');
      expect(toast).toBeInTheDocument();
      expect(toast).toHaveClass('group', 'pointer-events-auto');
    });

    it('renders with destructive variant', () => {
      render(
        <ToastProvider>
          <ToastViewport>
            <Toast variant="destructive" data-testid="toast">
              <ToastTitle>Error Toast</ToastTitle>
            </Toast>
          </ToastViewport>
        </ToastProvider>
      );

      const toast = screen.getByTestId('toast');
      expect(toast).toHaveClass('destructive');
    });

    it('applies custom className', () => {
      render(
        <ToastProvider>
          <ToastViewport>
            <Toast className="custom-toast" data-testid="toast">
              <ToastTitle>Custom Toast</ToastTitle>
            </Toast>
          </ToastViewport>
        </ToastProvider>
      );

      const toast = screen.getByTestId('toast');
      expect(toast).toHaveClass('custom-toast');
    });
  });

  describe('ToastAction', () => {
    it('renders as button with correct attributes', () => {
      render(
        <ToastProvider>
          <ToastViewport>
            <Toast>
              <ToastAction altText="Undo action">Undo</ToastAction>
            </Toast>
          </ToastViewport>
        </ToastProvider>
      );

      const action = screen.getByRole('button', { name: /undo/i });
      expect(action).toBeInTheDocument();
      expect(action).toHaveClass('inline-flex', 'h-8', 'shrink-0');
    });

    it('applies custom className', () => {
      render(
        <ToastProvider>
          <ToastViewport>
            <Toast>
              <ToastAction altText="Custom action" className="custom-action">
                Action
              </ToastAction>
            </Toast>
          </ToastViewport>
        </ToastProvider>
      );

      const action = screen.getByRole('button');
      expect(action).toHaveClass('custom-action');
    });
  });

  describe('ToastClose', () => {
    it('renders close button', () => {
      render(
        <ToastProvider>
          <ToastViewport>
            <Toast>
              <ToastClose />
            </Toast>
          </ToastViewport>
        </ToastProvider>
      );

      const closeButton = screen.getByRole('button');
      expect(closeButton).toBeInTheDocument();
      expect(closeButton).toHaveClass('absolute', 'right-2', 'top-2');
    });

    it('applies custom className', () => {
      render(
        <ToastProvider>
          <ToastViewport>
            <Toast>
              <ToastClose className="custom-close" />
            </Toast>
          </ToastViewport>
        </ToastProvider>
      );

      const closeButton = screen.getByRole('button');
      expect(closeButton).toHaveClass('custom-close');
    });
  });

  describe('ToastTitle', () => {
    it('renders title text', () => {
      render(
        <ToastProvider>
          <ToastViewport>
            <Toast>
              <ToastTitle>Toast Title</ToastTitle>
            </Toast>
          </ToastViewport>
        </ToastProvider>
      );

      expect(screen.getByText('Toast Title')).toBeInTheDocument();
    });

    it('applies correct styling classes', () => {
      render(
        <ToastProvider>
          <ToastViewport>
            <Toast>
              <ToastTitle data-testid="toast-title">Toast Title</ToastTitle>
            </Toast>
          </ToastViewport>
        </ToastProvider>
      );

      const title = screen.getByTestId('toast-title');
      expect(title).toHaveClass('text-sm', 'font-semibold');
    });

    it('applies custom className', () => {
      render(
        <ToastProvider>
          <ToastViewport>
            <Toast>
              <ToastTitle className="custom-title">Toast Title</ToastTitle>
            </Toast>
          </ToastViewport>
        </ToastProvider>
      );

      const title = screen.getByText('Toast Title');
      expect(title).toHaveClass('custom-title');
    });
  });

  describe('ToastDescription', () => {
    it('renders description text', () => {
      render(
        <ToastProvider>
          <ToastViewport>
            <Toast>
              <ToastDescription>Toast description content</ToastDescription>
            </Toast>
          </ToastViewport>
        </ToastProvider>
      );

      expect(screen.getByText('Toast description content')).toBeInTheDocument();
    });

    it('applies correct styling classes', () => {
      render(
        <ToastProvider>
          <ToastViewport>
            <Toast>
              <ToastDescription data-testid="toast-description">
                Description
              </ToastDescription>
            </Toast>
          </ToastViewport>
        </ToastProvider>
      );

      const description = screen.getByTestId('toast-description');
      expect(description).toHaveClass('text-sm', 'opacity-90');
    });

    it('applies custom className', () => {
      render(
        <ToastProvider>
          <ToastViewport>
            <Toast>
              <ToastDescription className="custom-description">
                Description
              </ToastDescription>
            </Toast>
          </ToastViewport>
        </ToastProvider>
      );

      const description = screen.getByText('Description');
      expect(description).toHaveClass('custom-description');
    });
  });

  describe('ToastViewport', () => {
    it('renders viewport container', () => {
      render(
        <ToastProvider>
          <ToastViewport data-testid="toast-viewport" />
        </ToastProvider>
      );

      const viewport = screen.getByTestId('toast-viewport');
      expect(viewport).toBeInTheDocument();
      expect(viewport).toHaveClass('fixed', 'top-0', 'z-[100]');
    });

    it('applies custom className', () => {
      render(
        <ToastProvider>
          <ToastViewport
            data-testid="toast-viewport"
            className="custom-viewport"
          />
        </ToastProvider>
      );

      const viewport = screen.getByTestId('toast-viewport');
      expect(viewport).toHaveClass('custom-viewport');
    });
  });

  describe('Complete Toast Example', () => {
    it('renders complete toast with all components', () => {
      render(
        <ToastProvider>
          <ToastViewport>
            <Toast data-testid="complete-toast">
              <div className="grid gap-1">
                <ToastTitle>Complete Toast</ToastTitle>
                <ToastDescription>
                  This is a complete toast with all components
                </ToastDescription>
              </div>
              <ToastAction altText="Undo the action">Undo</ToastAction>
              <ToastClose />
            </Toast>
          </ToastViewport>
        </ToastProvider>
      );

      expect(screen.getByText('Complete Toast')).toBeInTheDocument();
      expect(
        screen.getByText('This is a complete toast with all components')
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /undo/i })).toBeInTheDocument();
      const closeButton = screen
        .getAllByRole('button')
        .find(btn => btn.getAttribute('aria-label') === 'Close');
      expect(closeButton).toBeInTheDocument();
    });

    it('renders destructive toast variant', () => {
      render(
        <ToastProvider>
          <ToastViewport>
            <Toast variant="destructive" data-testid="destructive-toast">
              <ToastTitle>Error</ToastTitle>
              <ToastDescription>Something went wrong</ToastDescription>
              <ToastClose />
            </Toast>
          </ToastViewport>
        </ToastProvider>
      );

      const toast = screen.getByTestId('destructive-toast');
      expect(toast).toHaveClass('destructive');
      expect(screen.getByText('Error')).toBeInTheDocument();
      expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA attributes', () => {
      render(
        <ToastProvider>
          <Toast>
            <ToastTitle>Accessible Toast</ToastTitle>
            <ToastDescription>This toast is accessible</ToastDescription>
          </Toast>
          <ToastViewport />
        </ToastProvider>
      );

      const viewport = screen.getByRole('region');
      expect(viewport).toHaveAttribute(
        'aria-label',
        expect.stringContaining('Notifications')
      );
    });

    it('close button has proper accessibility', () => {
      render(
        <ToastProvider>
          <ToastViewport>
            <Toast>
              <ToastTitle>Toast with close</ToastTitle>
              <ToastClose />
            </Toast>
          </ToastViewport>
        </ToastProvider>
      );

      const closeButton = screen.getByRole('button');
      expect(closeButton).toHaveAttribute('aria-label', 'Close');
    });
  });
});
