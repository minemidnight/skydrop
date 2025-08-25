import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { Label } from './label';

describe('Label', () => {
  it('renders with default props', () => {
    render(<Label>Test Label</Label>);

    const label = screen.getByText('Test Label');
    expect(label).toBeInTheDocument();
    expect(label).toHaveClass('text-sm', 'font-medium', 'leading-none');
  });

  it('applies custom className', () => {
    render(<Label className="custom-class">Custom Label</Label>);

    const label = screen.getByText('Custom Label');
    expect(label).toHaveClass('custom-class');
  });

  it('forwards ref correctly', () => {
    let labelRef: HTMLLabelElement | null = null;

    render(
      <Label
        ref={ref => {
          labelRef = ref;
        }}
      >
        Ref Label
      </Label>
    );

    expect(labelRef).toBeInstanceOf(HTMLLabelElement);
  });

  it('passes through HTML label attributes', () => {
    render(
      <Label htmlFor="test-input" id="test-label" data-testid="custom-label">
        Associated Label
      </Label>
    );

    const label = screen.getByTestId('custom-label');
    expect(label).toHaveAttribute('for', 'test-input');
    expect(label).toHaveAttribute('id', 'test-label');
  });

  it('works with form inputs', () => {
    render(
      <div>
        <Label htmlFor="username">Username</Label>
        <input id="username" type="text" />
      </div>
    );

    const label = screen.getByText('Username');
    const input = screen.getByRole('textbox');

    expect(label).toHaveAttribute('for', 'username');
    expect(input).toHaveAttribute('id', 'username');
  });

  it('has peer-disabled styling classes', () => {
    render(<Label>Peer Disabled Label</Label>);

    const label = screen.getByText('Peer Disabled Label');
    expect(label).toHaveClass(
      'peer-disabled:cursor-not-allowed',
      'peer-disabled:opacity-70'
    );
  });

  it('supports aria attributes', () => {
    render(
      <Label aria-describedby="help-text" aria-required="true">
        Accessible Label
      </Label>
    );

    const label = screen.getByText('Accessible Label');
    expect(label).toHaveAttribute('aria-describedby', 'help-text');
    expect(label).toHaveAttribute('aria-required', 'true');
  });

  it('renders children correctly', () => {
    render(
      <Label>
        <span>Required</span>
        <span className="text-red-500">*</span>
      </Label>
    );

    expect(screen.getByText('Required')).toBeInTheDocument();
    expect(screen.getByText('*')).toBeInTheDocument();
  });

  it('has correct display name', () => {
    expect(Label.displayName).toBe('Label');
  });

  describe('form integration', () => {
    it('associates with input via htmlFor', () => {
      render(
        <form>
          <Label htmlFor="email">Email Address</Label>
          <input id="email" type="email" name="email" />
        </form>
      );

      const label = screen.getByText('Email Address');
      const input = screen.getByRole('textbox');

      // Verify association
      expect(label).toHaveAttribute('for', 'email');
      expect(input).toHaveAttribute('id', 'email');

      // Test focus programmatically since jsdom doesn't handle label clicks perfectly
      input.focus();
      expect(input).toHaveFocus();
    });

    it('works with nested input', () => {
      render(
        <Label>
          Nested Input
          <input type="text" />
        </Label>
      );

      const label = screen.getByText('Nested Input');
      const input = screen.getByRole('textbox');

      // Verify nested structure
      expect(label).toContainElement(input);

      // Test focus programmatically
      input.focus();
      expect(input).toHaveFocus();
    });

    it('supports required field indication', () => {
      render(
        <Label htmlFor="required-field">
          Name <span aria-label="required">*</span>
        </Label>
      );

      expect(screen.getByText('Name')).toBeInTheDocument();
      expect(screen.getByLabelText('required')).toBeInTheDocument();
    });
  });

  describe('styling variations', () => {
    it('combines base classes with custom classes', () => {
      render(<Label className="text-blue-600 bg-gray-100">Styled Label</Label>);

      const label = screen.getByText('Styled Label');
      expect(label).toHaveClass('text-sm'); // base class
      expect(label).toHaveClass('font-medium'); // base class
      expect(label).toHaveClass('text-blue-600'); // custom class
      expect(label).toHaveClass('bg-gray-100'); // custom class (non-conflicting)
    });

    it('handles conditional styling', () => {
      const isError = true;
      render(
        <Label className={isError ? 'text-red-600' : 'text-gray-600'}>
          Conditional Label
        </Label>
      );

      const label = screen.getByText('Conditional Label');
      expect(label).toHaveClass('text-red-600');
    });
  });

  describe('accessibility compliance', () => {
    it('maintains semantic label behavior', () => {
      render(
        <div>
          <Label htmlFor="accessible-input">Accessible Label</Label>
          <input
            id="accessible-input"
            type="text"
            aria-describedby="help-text"
          />
          <div id="help-text">This is help text</div>
        </div>
      );

      const label = screen.getByText('Accessible Label');
      const input = screen.getByRole('textbox');

      expect(label.tagName).toBe('LABEL');
      expect(label).toHaveAttribute('for', 'accessible-input');
      expect(input).toHaveAttribute('aria-describedby', 'help-text');
    });

    it('supports screen reader attributes', () => {
      render(
        <Label htmlFor="sr-input" aria-live="polite" role="label">
          Screen Reader Label
        </Label>
      );

      const label = screen.getByText('Screen Reader Label');
      expect(label).toHaveAttribute('aria-live', 'polite');
      expect(label).toHaveAttribute('role', 'label');
    });
  });

  describe('Radix UI integration', () => {
    it('inherits Radix Label functionality', () => {
      render(<Label htmlFor="radix-input">Radix Label</Label>);

      const label = screen.getByText('Radix Label');
      // Should be a proper label element from Radix
      expect(label.tagName).toBe('LABEL');
    });

    it('supports Radix-specific props', () => {
      render(
        <Label htmlFor="radix-advanced" onMouseDown={e => e.preventDefault()}>
          Advanced Radix Label
        </Label>
      );

      const label = screen.getByText('Advanced Radix Label');
      expect(label).toBeInTheDocument();
    });
  });
});
