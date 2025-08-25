import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import * as React from 'react';
import { Textarea } from './textarea';

describe('Textarea', () => {
  it('renders with default props', () => {
    render(<Textarea />);

    const textarea = screen.getByRole('textbox');
    expect(textarea).toBeInTheDocument();
    expect(textarea).toHaveClass(
      'flex',
      'min-h-[80px]',
      'w-full',
      'rounded-md'
    );
  });

  it('applies custom className', () => {
    render(<Textarea className="custom-class" />);

    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveClass('custom-class');
  });

  it('forwards ref correctly', () => {
    let textareaRef: HTMLTextAreaElement | null = null;

    render(
      <Textarea
        ref={ref => {
          textareaRef = ref;
        }}
      />
    );

    expect(textareaRef).toBeInstanceOf(HTMLTextAreaElement);
  });

  it('handles placeholder text', () => {
    render(<Textarea placeholder="Enter your message" />);

    const textarea = screen.getByPlaceholderText('Enter your message');
    expect(textarea).toBeInTheDocument();
    expect(textarea).toHaveClass('placeholder:text-muted-foreground');
  });

  it('handles disabled state', () => {
    render(<Textarea disabled />);

    const textarea = screen.getByRole('textbox');
    expect(textarea).toBeDisabled();
    expect(textarea).toHaveClass(
      'disabled:cursor-not-allowed',
      'disabled:opacity-50'
    );
  });

  it('handles value and onChange', () => {
    const handleChange = vi.fn();
    render(<Textarea value="test value" onChange={handleChange} />);

    const textarea = screen.getByRole('textbox') as HTMLTextAreaElement;
    expect(textarea.value).toBe('test value');

    fireEvent.change(textarea, { target: { value: 'new value' } });
    expect(handleChange).toHaveBeenCalled();
  });

  it('passes through HTML textarea attributes', () => {
    render(
      <Textarea
        id="test-textarea"
        name="testName"
        required
        maxLength={500}
        minLength={10}
        rows={5}
        cols={40}
        data-testid="custom-textarea"
        aria-label="Custom textarea"
        autoComplete="off"
        autoFocus
      />
    );

    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveAttribute('id', 'test-textarea');
    expect(textarea).toHaveAttribute('name', 'testName');
    expect(textarea).toHaveAttribute('required');
    expect(textarea).toHaveAttribute('maxlength', '500');
    expect(textarea).toHaveAttribute('minlength', '10');
    expect(textarea).toHaveAttribute('rows', '5');
    expect(textarea).toHaveAttribute('cols', '40');
    expect(textarea).toHaveAttribute('data-testid', 'custom-textarea');
    expect(textarea).toHaveAttribute('aria-label', 'Custom textarea');
    expect(textarea).toHaveAttribute('autocomplete', 'off');
    expect(textarea).toHaveFocus();
  });

  it('has correct display name', () => {
    expect(Textarea.displayName).toBe('Textarea');
  });

  describe('styling classes', () => {
    it('has base styling classes', () => {
      render(<Textarea />);

      const textarea = screen.getByRole('textbox');
      expect(textarea).toHaveClass(
        'flex',
        'min-h-[80px]',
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
      render(<Textarea />);

      const textarea = screen.getByRole('textbox');
      expect(textarea).toHaveClass(
        'focus-visible:outline-none',
        'focus-visible:ring-2',
        'focus-visible:ring-ring',
        'focus-visible:ring-offset-2'
      );
    });

    it('has ring offset classes', () => {
      render(<Textarea />);

      const textarea = screen.getByRole('textbox');
      expect(textarea).toHaveClass('ring-offset-background');
    });
  });

  describe('accessibility', () => {
    it('is focusable by default', () => {
      render(<Textarea />);

      const textarea = screen.getByRole('textbox');
      textarea.focus();
      expect(textarea).toHaveFocus();
    });

    it('is not focusable when disabled', () => {
      render(<Textarea disabled />);

      const textarea = screen.getByRole('textbox');
      textarea.focus();
      expect(textarea).not.toHaveFocus();
    });

    it('supports aria attributes', () => {
      render(
        <Textarea
          aria-describedby="help-text"
          aria-invalid="true"
          aria-required="true"
        />
      );

      const textarea = screen.getByRole('textbox');
      expect(textarea).toHaveAttribute('aria-describedby', 'help-text');
      expect(textarea).toHaveAttribute('aria-invalid', 'true');
      expect(textarea).toHaveAttribute('aria-required', 'true');
    });
  });

  describe('form integration', () => {
    it('works with form submission', () => {
      const handleSubmit = vi.fn(e => e.preventDefault());

      render(
        <form onSubmit={handleSubmit}>
          <Textarea name="message" defaultValue="test message" />
          <button type="submit">Submit</button>
        </form>
      );

      fireEvent.click(screen.getByRole('button'));

      expect(handleSubmit).toHaveBeenCalled();
    });

    it('supports controlled textarea pattern', () => {
      const TestComponent = () => {
        const [value, setValue] = React.useState('');
        return (
          <Textarea
            value={value}
            onChange={e => setValue(e.target.value)}
            data-testid="controlled-textarea"
          />
        );
      };

      render(<TestComponent />);

      const textarea = screen.getByTestId(
        'controlled-textarea'
      ) as HTMLTextAreaElement;
      expect(textarea.value).toBe('');

      fireEvent.change(textarea, { target: { value: 'controlled text' } });
      expect(textarea.value).toBe('controlled text');
    });

    it('supports uncontrolled textarea pattern', () => {
      render(<Textarea defaultValue="uncontrolled text" />);

      const textarea = screen.getByRole('textbox') as HTMLTextAreaElement;
      expect(textarea.value).toBe('uncontrolled text');

      fireEvent.change(textarea, { target: { value: 'changed text' } });
      expect(textarea.value).toBe('changed text');
    });
  });

  describe('resize behavior', () => {
    it('allows resizing by default', () => {
      render(<Textarea />);

      const textarea = screen.getByRole('textbox');
      // Default textarea should be resizable (no resize: none class)
      expect(textarea).not.toHaveClass('resize-none');
    });

    it('can disable resizing with custom class', () => {
      render(<Textarea className="resize-none" />);

      const textarea = screen.getByRole('textbox');
      expect(textarea).toHaveClass('resize-none');
    });
  });

  describe('size variations', () => {
    it('supports custom height', () => {
      render(<Textarea className="h-32" />);

      const textarea = screen.getByRole('textbox');
      expect(textarea).toHaveClass('h-32');
    });

    it('maintains minimum height', () => {
      render(<Textarea />);

      const textarea = screen.getByRole('textbox');
      expect(textarea).toHaveClass('min-h-[80px]');
    });

    it('supports rows attribute for height control', () => {
      render(<Textarea rows={10} />);

      const textarea = screen.getByRole('textbox');
      expect(textarea).toHaveAttribute('rows', '10');
    });
  });

  describe('event handling', () => {
    it('handles focus and blur events', () => {
      const handleFocus = vi.fn();
      const handleBlur = vi.fn();

      render(<Textarea onFocus={handleFocus} onBlur={handleBlur} />);

      const textarea = screen.getByRole('textbox');

      fireEvent.focus(textarea);
      expect(handleFocus).toHaveBeenCalledTimes(1);

      fireEvent.blur(textarea);
      expect(handleBlur).toHaveBeenCalledTimes(1);
    });

    it('handles keyboard events', () => {
      const handleKeyDown = vi.fn();
      const handleKeyUp = vi.fn();

      render(<Textarea onKeyDown={handleKeyDown} onKeyUp={handleKeyUp} />);

      const textarea = screen.getByRole('textbox');

      fireEvent.keyDown(textarea, { key: 'Enter' });
      expect(handleKeyDown).toHaveBeenCalledTimes(1);

      fireEvent.keyUp(textarea, { key: 'Enter' });
      expect(handleKeyUp).toHaveBeenCalledTimes(1);
    });

    it('handles input event', () => {
      const handleInput = vi.fn();

      render(<Textarea onInput={handleInput} />);

      const textarea = screen.getByRole('textbox');
      fireEvent.input(textarea, { target: { value: 'input text' } });

      expect(handleInput).toHaveBeenCalledTimes(1);
    });
  });

  describe('validation', () => {
    it('supports HTML5 validation attributes', () => {
      render(<Textarea required minLength={10} maxLength={100} />);

      const textarea = screen.getByRole('textbox');
      expect(textarea).toHaveAttribute('required');
      expect(textarea).toHaveAttribute('minlength', '10');
      expect(textarea).toHaveAttribute('maxlength', '100');
    });

    it('works with form validation', () => {
      render(
        <form>
          <Textarea required name="required-field" />
          <button type="submit">Submit</button>
        </form>
      );

      const textarea = screen.getByRole('textbox');

      // Should be invalid when empty and required
      expect(textarea).toBeInvalid();

      // Add some text
      fireEvent.change(textarea, { target: { value: 'valid text' } });
      expect(textarea).toBeValid();
    });
  });
});
