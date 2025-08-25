import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { Avatar, AvatarImage, AvatarFallback } from './avatar';

describe('Avatar Components', () => {
  describe('Avatar', () => {
    it('renders with default props', () => {
      render(<Avatar data-testid="avatar" />);

      const avatar = screen.getByTestId('avatar');
      expect(avatar).toBeInTheDocument();
      expect(avatar).toHaveClass(
        'relative',
        'flex',
        'h-10',
        'w-10',
        'shrink-0',
        'overflow-hidden',
        'rounded-full'
      );
    });

    it('applies custom className', () => {
      render(<Avatar className="custom-avatar" data-testid="avatar" />);

      const avatar = screen.getByTestId('avatar');
      expect(avatar).toHaveClass('custom-avatar');
    });

    it('has correct display name', () => {
      expect(Avatar.displayName).toBe('Avatar');
    });
  });

  describe('AvatarImage', () => {
    it('has correct display name', () => {
      expect(AvatarImage.displayName).toBe('AvatarImage');
    });

    it('renders within Avatar container', () => {
      render(
        <Avatar data-testid="avatar-container">
          <AvatarImage src="/test.jpg" alt="Test" />
        </Avatar>
      );

      const container = screen.getByTestId('avatar-container');
      expect(container).toBeInTheDocument();
    });
  });

  describe('AvatarFallback', () => {
    it('renders fallback content', () => {
      render(
        <Avatar>
          <AvatarFallback>JD</AvatarFallback>
        </Avatar>
      );

      const fallback = screen.getByText('JD');
      expect(fallback).toBeInTheDocument();
    });

    it('applies default styling classes', () => {
      render(
        <Avatar>
          <AvatarFallback data-testid="avatar-fallback">JD</AvatarFallback>
        </Avatar>
      );

      const fallback = screen.getByTestId('avatar-fallback');
      expect(fallback).toHaveClass(
        'flex',
        'h-full',
        'w-full',
        'items-center',
        'justify-center',
        'rounded-full',
        'bg-muted'
      );
    });

    it('has correct display name', () => {
      expect(AvatarFallback.displayName).toBe('AvatarFallback');
    });
  });

  describe('Avatar composition', () => {
    it('works with only fallback', () => {
      render(
        <Avatar>
          <AvatarFallback>JD</AvatarFallback>
        </Avatar>
      );

      const fallback = screen.getByText('JD');
      expect(fallback).toBeInTheDocument();
    });

    it('renders complete avatar structure', () => {
      render(
        <Avatar data-testid="complete-avatar">
          <AvatarImage src="/test.jpg" alt="Test" />
          <AvatarFallback>JD</AvatarFallback>
        </Avatar>
      );

      const avatar = screen.getByTestId('complete-avatar');
      expect(avatar).toBeInTheDocument();

      const fallback = screen.getByText('JD');
      expect(fallback).toBeInTheDocument();
    });
  });

  describe('accessibility', () => {
    it('fallback provides text content for screen readers', () => {
      render(
        <Avatar>
          <AvatarFallback>John Doe</AvatarFallback>
        </Avatar>
      );

      const fallback = screen.getByText('John Doe');
      expect(fallback).toBeInTheDocument();
    });

    it('supports aria attributes on avatar container', () => {
      render(
        <Avatar aria-label="User avatar" data-testid="avatar">
          <AvatarFallback>JD</AvatarFallback>
        </Avatar>
      );

      const avatar = screen.getByTestId('avatar');
      expect(avatar).toHaveAttribute('aria-label', 'User avatar');
    });
  });
});
