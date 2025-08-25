import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { Badge, badgeVariants } from './badge';

describe('Badge', () => {
  it('renders with default props', () => {
    render(<Badge>Default Badge</Badge>);

    const badge = screen.getByText('Default Badge');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveClass('inline-flex', 'items-center', 'rounded-full');
  });

  it('renders with different variants', () => {
    const variants = [
      'default',
      'secondary',
      'destructive',
      'outline',
    ] as const;

    variants.forEach(variant => {
      const { unmount } = render(
        <Badge variant={variant}>{variant} Badge</Badge>
      );
      const badge = screen.getByText(`${variant} Badge`);

      // Check that variant-specific classes are applied
      const variantClasses = badgeVariants({ variant });
      expect(badge).toHaveClass(
        ...variantClasses.split(' ').filter(cls => cls.length > 0)
      );

      unmount();
    });
  });

  it('applies custom className', () => {
    render(<Badge className="custom-class">Custom Badge</Badge>);

    const badge = screen.getByText('Custom Badge');
    expect(badge).toHaveClass('custom-class');
  });

  it('passes through HTML div attributes', () => {
    render(
      <Badge
        id="test-badge"
        data-testid="custom-badge"
        aria-label="Custom badge"
        role="status"
      >
        Attributed Badge
      </Badge>
    );

    const badge = screen.getByText('Attributed Badge');
    expect(badge).toHaveAttribute('id', 'test-badge');
    expect(badge).toHaveAttribute('data-testid', 'custom-badge');
    expect(badge).toHaveAttribute('aria-label', 'Custom badge');
    expect(badge).toHaveAttribute('role', 'status');
  });

  it('renders children correctly', () => {
    render(
      <Badge>
        <span>Icon</span>
        Badge Text
      </Badge>
    );

    expect(screen.getByText('Icon')).toBeInTheDocument();
    expect(screen.getByText('Badge Text')).toBeInTheDocument();
  });

  describe('badgeVariants', () => {
    it('generates correct classes for default variant', () => {
      const classes = badgeVariants();
      expect(classes).toContain('bg-primary');
      expect(classes).toContain('text-primary-foreground');
      expect(classes).toContain('border-transparent');
    });

    it('generates correct classes for secondary variant', () => {
      const classes = badgeVariants({ variant: 'secondary' });
      expect(classes).toContain('bg-secondary');
      expect(classes).toContain('text-secondary-foreground');
    });

    it('generates correct classes for destructive variant', () => {
      const classes = badgeVariants({ variant: 'destructive' });
      expect(classes).toContain('bg-destructive');
      expect(classes).toContain('text-destructive-foreground');
    });

    it('generates correct classes for outline variant', () => {
      const classes = badgeVariants({ variant: 'outline' });
      expect(classes).toContain('text-foreground');
      expect(classes).not.toContain('bg-primary');
    });

    it('handles custom className', () => {
      const classes = badgeVariants({ className: 'custom-class' });
      expect(classes).toContain('custom-class');
    });
  });

  describe('styling classes', () => {
    it('has base styling classes', () => {
      render(<Badge>Styled Badge</Badge>);

      const badge = screen.getByText('Styled Badge');
      expect(badge).toHaveClass(
        'inline-flex',
        'items-center',
        'rounded-full',
        'border',
        'px-2.5',
        'py-0.5',
        'text-xs',
        'font-semibold'
      );
    });

    it('has transition classes', () => {
      render(<Badge>Transition Badge</Badge>);

      const badge = screen.getByText('Transition Badge');
      expect(badge).toHaveClass('transition-colors');
    });

    it('has focus classes', () => {
      render(<Badge>Focus Badge</Badge>);

      const badge = screen.getByText('Focus Badge');
      expect(badge).toHaveClass(
        'focus:outline-none',
        'focus:ring-2',
        'focus:ring-ring',
        'focus:ring-offset-2'
      );
    });

    it('has hover classes for default variant', () => {
      render(<Badge variant="default">Hover Badge</Badge>);

      const badge = screen.getByText('Hover Badge');
      expect(badge).toHaveClass('hover:bg-primary/80');
    });

    it('has hover classes for secondary variant', () => {
      render(<Badge variant="secondary">Secondary Badge</Badge>);

      const badge = screen.getByText('Secondary Badge');
      expect(badge).toHaveClass('hover:bg-secondary/80');
    });

    it('has hover classes for destructive variant', () => {
      render(<Badge variant="destructive">Destructive Badge</Badge>);

      const badge = screen.getByText('Destructive Badge');
      expect(badge).toHaveClass('hover:bg-destructive/80');
    });
  });

  describe('accessibility', () => {
    it('can be focused when tabIndex is set', () => {
      render(<Badge tabIndex={0}>Focusable Badge</Badge>);

      const badge = screen.getByText('Focusable Badge');
      badge.focus();
      expect(badge).toHaveFocus();
    });

    it('supports aria attributes', () => {
      render(
        <Badge
          aria-describedby="badge-description"
          aria-live="polite"
          role="status"
        >
          Accessible Badge
        </Badge>
      );

      const badge = screen.getByText('Accessible Badge');
      expect(badge).toHaveAttribute('aria-describedby', 'badge-description');
      expect(badge).toHaveAttribute('aria-live', 'polite');
      expect(badge).toHaveAttribute('role', 'status');
    });
  });

  describe('content variations', () => {
    it('renders with text content', () => {
      render(<Badge>Text Badge</Badge>);
      expect(screen.getByText('Text Badge')).toBeInTheDocument();
    });

    it('renders with number content', () => {
      render(<Badge>42</Badge>);
      expect(screen.getByText('42')).toBeInTheDocument();
    });

    it('renders with mixed content', () => {
      render(
        <Badge>
          <span className="mr-1">🔥</span>
          Hot
        </Badge>
      );

      expect(screen.getByText('🔥')).toBeInTheDocument();
      expect(screen.getByText('Hot')).toBeInTheDocument();
    });

    it('renders empty badge', () => {
      render(<Badge data-testid="empty-badge" />);

      const badge = screen.getByTestId('empty-badge');
      expect(badge).toBeInTheDocument();
      expect(badge).toBeEmptyDOMElement();
    });
  });

  describe('variant combinations', () => {
    it('combines variant with custom classes correctly', () => {
      render(
        <Badge variant="outline" className="bg-blue-100">
          Outline Badge
        </Badge>
      );

      const badge = screen.getByText('Outline Badge');
      expect(badge).toHaveClass('text-foreground'); // from outline variant
      expect(badge).toHaveClass('bg-blue-100'); // custom class (non-conflicting)
    });

    it('maintains base classes with all variants', () => {
      const variants = [
        'default',
        'secondary',
        'destructive',
        'outline',
      ] as const;

      variants.forEach(variant => {
        const { unmount } = render(<Badge variant={variant}>Test</Badge>);
        const badge = screen.getByText('Test');

        // All variants should have these base classes
        expect(badge).toHaveClass(
          'inline-flex',
          'items-center',
          'rounded-full'
        );

        unmount();
      });
    });
  });

  describe('event handling', () => {
    it('handles click events', () => {
      const handleClick = vi.fn();
      render(<Badge onClick={handleClick}>Clickable Badge</Badge>);

      const badge = screen.getByText('Clickable Badge');
      fireEvent.click(badge);

      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('handles mouse events', () => {
      const handleMouseEnter = vi.fn();
      const handleMouseLeave = vi.fn();

      render(
        <Badge onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
          Hover Badge
        </Badge>
      );

      const badge = screen.getByText('Hover Badge');

      fireEvent.mouseEnter(badge);
      expect(handleMouseEnter).toHaveBeenCalledTimes(1);

      fireEvent.mouseLeave(badge);
      expect(handleMouseLeave).toHaveBeenCalledTimes(1);
    });
  });
});
