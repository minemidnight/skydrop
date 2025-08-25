import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import * as React from 'react';
import { Input } from './input';

describe('Input', () => {
  it('renders with default props', () => {
    render(<Input />);

    const input = screen.getByRole('textbox');
    expect(input).toBeInTheDocument();
    expect(input).toHaveClass('flex', 'h-10', 'w-full', 'rounded-md');
  });

  it('applies custom className', () => {
    render(<Input className="custom-class" />);

    const input = screen.getByRole('textbox');
    expect(input).toHaveClass('custom-class');
  });

  it('forwards ref correctly', () => {
    let inputRef: HTMLInputElement | null = null;

    render(
      <Input
        ref={ref => {
          inputRef = ref;
        }}
      />
    );

    expect(inputRef).toBeInstanceOf(HTMLInputElement);
  });

  it('handles different input types', () => {
    const types = [
      'text',
      'email',
      'password',
      'number',
      'tel',
      'url',
    ] as const;

    types.forEach(type => {
      const { unmount } = render(
        <Input type={type} data-testid={`input-${type}`} />
      );
      const input = screen.getByTestId(`input-${type}`);
      expect(input).toHaveAttribute('type', type);
      unmount();
    });
  });

  it('handles placeholder text', () => {
    render(<Input placeholder="Enter your name" />);

    const input = screen.getByPlaceholderText('Enter your name');
    expect(input).toBeInTheDocument();
    expect(input).toHaveClass('placeholder:text-muted-foreground');
  });

  it('handles disabled state', () => {
    render(<Input disabled />);

    const input = screen.getByRole('textbox');
    expect(input).toBeDisabled();
    expect(input).toHaveClass(
      'disabled:cursor-not-allowed',
      'disabled:opacity-50'
    );
  });

  it('handles value and onChange', () => {
    const handleChange = vi.fn();
    render(<Input value="test value" onChange={handleChange} />);

    const input = screen.getByRole('textbox') as HTMLInputElement;
    expect(input.value).toBe('test value');

    fireEvent.change(input, { target: { value: 'new value' } });
    expect(handleChange).toHaveBeenCalled();
  });

  it('passes through HTML input attributes', () => {
    render(
      <Input
        id="test-input"
        name="testName"
        required
        maxLength={100}
        minLength={5}
        pattern="[A-Za-z]+"
        data-testid="custom-input"
        aria-label="Custom input"
        autoComplete="name"
        autoFocus
      />
    );

    const input = screen.getByRole('textbox');
    expect(input).toHaveAttribute('id', 'test-input');
    expect(input).toHaveAttribute('name', 'testName');
    expect(input).toHaveAttribute('required');
    expect(input).toHaveAttribute('maxlength', '100');
    expect(input).toHaveAttribute('minlength', '5');
    expect(input).toHaveAttribute('pattern', '[A-Za-z]+');
    expect(input).toHaveAttribute('data-testid', 'custom-input');
    expect(input).toHaveAttribute('aria-label', 'Custom input');
    expect(input).toHaveAttribute('autocomplete', 'name');
    expect(input).toHaveFocus();
  });

  it('has correct display name', () => {
    expect(Input.displayName).toBe('Input');
  });

  describe('styling classes', () => {
    it('has base styling classes', () => {
      render(<Input />);

      const input = screen.getByRole('textbox');
      expect(input).toHaveClass(
        'flex',
        'h-10',
        'w-full',
        'rounded-md',
        'border',
        'border-input',
        'bg-background',
        'px-3',
        'py-2',
        'text-sm'
      );
    });

    it('has focus styling classes', () => {
      render(<Input />);

      const input = screen.getByRole('textbox');
      expect(input).toHaveClass(
        'focus-visible:outline-none',
        'focus-visible:ring-2',
        'focus-visible:ring-ring',
        'focus-visible:ring-offset-2'
      );
    });

    it('has file input styling classes', () => {
      render(<Input type="file" data-testid="file-input" />);

      const input = screen.getByTestId('file-input');
      expect(input).toHaveClass(
        'file:border-0',
        'file:bg-transparent',
        'file:text-sm',
        'file:font-medium'
      );
    });

    it('has ring offset classes', () => {
      render(<Input />);

      const input = screen.getByRole('textbox');
      expect(input).toHaveClass('ring-offset-background');
    });
  });

  describe('accessibility', () => {
    it('is focusable by default', () => {
      render(<Input />);

      const input = screen.getByRole('textbox');
      input.focus();
      expect(input).toHaveFocus();
    });

    it('is not focusable when disabled', () => {
      render(<Input disabled />);

      const input = screen.getByRole('textbox');
      input.focus();
      expect(input).not.toHaveFocus();
    });

    it('supports aria attributes', () => {
      render(
        <Input
          aria-describedby="help-text"
          aria-invalid="true"
          aria-required="true"
        />
      );

      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('aria-describedby', 'help-text');
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(input).toHaveAttribute('aria-required', 'true');
    });
  });

  describe('form integration', () => {
    it('works with form submission', () => {
      const handleSubmit = vi.fn(e => e.preventDefault());

      render(
        <form onSubmit={handleSubmit}>
          <Input name="username" defaultValue="testuser" />
          <button type="submit">Submit</button>
        </form>
      );

      const button = screen.getByRole('button');
      fireEvent.click(button);

      expect(handleSubmit).toHaveBeenCalled();
    });

    it('supports controlled input pattern', () => {
      const TestComponent = () => {
        const [value, setValue] = React.useState('');
        return (
          <Input
            value={value}
            onChange={e => setValue(e.target.value)}
            data-testid="controlled-input"
          />
        );
      };

      render(<TestComponent />);

      const input = screen.getByTestId('controlled-input') as HTMLInputElement;
      expect(input.value).toBe('');

      fireEvent.change(input, { target: { value: 'controlled' } });
      expect(input.value).toBe('controlled');
    });

    it('supports uncontrolled input pattern', () => {
      render(<Input defaultValue="uncontrolled" />);

      const input = screen.getByRole('textbox') as HTMLInputElement;
      expect(input.value).toBe('uncontrolled');

      fireEvent.change(input, { target: { value: 'changed' } });
      expect(input.value).toBe('changed');
    });
  });

  describe('special input types', () => {
    it('handles file input correctly', () => {
      render(<Input type="file" accept=".jpg,.png" data-testid="file-input" />);

      const input = screen.getByTestId('file-input');
      expect(input).toHaveAttribute('type', 'file');
      expect(input).toHaveAttribute('accept', '.jpg,.png');
    });

    it('handles number input correctly', () => {
      render(<Input type="number" min="0" max="100" step="1" />);

      const input = screen.getByRole('spinbutton');
      expect(input).toHaveAttribute('type', 'number');
      expect(input).toHaveAttribute('min', '0');
      expect(input).toHaveAttribute('max', '100');
      expect(input).toHaveAttribute('step', '1');
    });

    it('handles password input correctly', () => {
      render(<Input type="password" data-testid="password-input" />);

      const input = screen.getByTestId('password-input');
      expect(input).toHaveAttribute('type', 'password');
    });
  });
});
