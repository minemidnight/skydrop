import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { Button, buttonVariants } from './button';

describe('Button', () => {
  it('renders with default props', () => {
    render(<Button>Click me</Button>);

    const button = screen.getByRole('button', { name: 'Click me' });
    expect(button).toBeInTheDocument();
    expect(button).toHaveClass('inline-flex', 'items-center', 'justify-center');
  });

  it('renders with different variants', () => {
    const variants = [
      'default',
      'destructive',
      'outline',
      'secondary',
      'ghost',
      'link',
    ] as const;

    variants.forEach(variant => {
      const { unmount } = render(<Button variant={variant}>Button</Button>);
      const button = screen.getByRole('button');

      // Check that variant-specific classes are applied
      const variantClasses = buttonVariants({ variant });
      expect(button).toHaveClass(
        ...variantClasses.split(' ').filter(cls => cls.length > 0)
      );

      unmount();
    });
  });

  it('renders with different sizes', () => {
    const sizes = ['default', 'sm', 'lg', 'icon'] as const;

    sizes.forEach(size => {
      const { unmount } = render(<Button size={size}>Button</Button>);
      const button = screen.getByRole('button');

      // Check that size-specific classes are applied
      const sizeClasses = buttonVariants({ size });
      expect(button).toHaveClass(
        ...sizeClasses.split(' ').filter(cls => cls.length > 0)
      );

      unmount();
    });
  });

  it('applies custom className', () => {
    render(<Button className="custom-class">Button</Button>);

    const button = screen.getByRole('button');
    expect(button).toHaveClass('custom-class');
  });

  it('forwards ref correctly', () => {
    let buttonRef: HTMLButtonElement | null = null;

    render(
      <Button
        ref={ref => {
          buttonRef = ref;
        }}
      >
        Button
      </Button>
    );

    expect(buttonRef).toBeInstanceOf(HTMLButtonElement);
  });

  it('handles disabled state', () => {
    render(<Button disabled>Disabled Button</Button>);

    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
    expect(button).toHaveClass(
      'disabled:pointer-events-none',
      'disabled:opacity-50'
    );
  });

  it('passes through HTML button attributes', () => {
    render(
      <Button
        type="submit"
        id="test-button"
        data-testid="custom-button"
        aria-label="Custom button"
      >
        Button
      </Button>
    );

    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('type', 'submit');
    expect(button).toHaveAttribute('id', 'test-button');
    expect(button).toHaveAttribute('data-testid', 'custom-button');
    expect(button).toHaveAttribute('aria-label', 'Custom button');
  });

  it('renders as child component when asChild is true', () => {
    render(
      <Button asChild>
        <a href="/test">Link Button</a>
      </Button>
    );

    const link = screen.getByRole('link', { name: 'Link Button' });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/test');
    expect(link).toHaveClass('inline-flex', 'items-center', 'justify-center');
  });

  it('combines variant and size classes correctly', () => {
    render(
      <Button variant="outline" size="lg">
        Large Outline Button
      </Button>
    );

    const button = screen.getByRole('button');
    const combinedClasses = buttonVariants({ variant: 'outline', size: 'lg' });
    expect(button).toHaveClass(
      ...combinedClasses.split(' ').filter(cls => cls.length > 0)
    );
  });

  it('has correct display name', () => {
    expect(Button.displayName).toBe('Button');
  });

  describe('buttonVariants', () => {
    it('generates correct classes for default variant', () => {
      const classes = buttonVariants();
      expect(classes).toContain('bg-primary');
      expect(classes).toContain('text-primary-foreground');
      expect(classes).toContain('h-10');
    });

    it('generates correct classes for all variants', () => {
      const variants = [
        'default',
        'destructive',
        'outline',
        'secondary',
        'ghost',
        'link',
      ] as const;

      variants.forEach(variant => {
        const classes = buttonVariants({ variant });
        expect(classes).toBeTruthy();
        expect(typeof classes).toBe('string');
      });
    });

    it('generates correct classes for all sizes', () => {
      const sizes = ['default', 'sm', 'lg', 'icon'] as const;

      sizes.forEach(size => {
        const classes = buttonVariants({ size });
        expect(classes).toBeTruthy();
        expect(typeof classes).toBe('string');
      });
    });

    it('handles custom className', () => {
      const classes = buttonVariants({ className: 'custom-class' });
      expect(classes).toContain('custom-class');
    });
  });

  describe('accessibility', () => {
    it('is focusable by default', () => {
      render(<Button>Focusable Button</Button>);

      const button = screen.getByRole('button');
      button.focus();
      expect(button).toHaveFocus();
    });

    it('is not focusable when disabled', () => {
      render(<Button disabled>Disabled Button</Button>);

      const button = screen.getByRole('button');
      button.focus();
      expect(button).not.toHaveFocus();
    });

    it('supports keyboard navigation classes', () => {
      render(<Button>Keyboard Button</Button>);

      const button = screen.getByRole('button');
      expect(button).toHaveClass('focus-visible:outline-none');
      expect(button).toHaveClass('focus-visible:ring-2');
    });
  });

  describe('interaction states', () => {
    it('has hover classes', () => {
      render(<Button>Hover Button</Button>);

      const button = screen.getByRole('button');
      expect(button).toHaveClass('hover:bg-primary/90');
    });

    it('has active classes', () => {
      render(<Button>Active Button</Button>);

      const button = screen.getByRole('button');
      expect(button).toHaveClass('active:scale-95');
    });

    it('has transition classes', () => {
      render(<Button>Transition Button</Button>);

      const button = screen.getByRole('button');
      expect(button).toHaveClass('transition-all');
    });
  });
});
