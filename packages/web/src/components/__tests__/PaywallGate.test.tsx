import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PaywallGate } from '../PaywallGate';

// Mock the useAuth hook
vi.mock('@/hooks/useAuth', () => ({
  useAuth: vi.fn(),
}));

// Mock Next.js Link component
vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const mockUseAuth = vi.mocked((await import('@/hooks/useAuth')).useAuth);

describe('PaywallGate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should show loading state when auth is loading', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      subscription: null,
      isLoading: true,
      refreshAuth: vi.fn(),
    });

    render(
      <PaywallGate isPremium={true}>
        <div>Premium content</div>
      </PaywallGate>
    );

    const generics = screen.getAllByRole('generic');
    const skeleton = generics.find(el =>
      el.classList.contains('animate-pulse')
    ) as HTMLElement | undefined;
    expect(skeleton).toBeTruthy();
  });

  it('should show content when not premium', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      subscription: null,
      isLoading: false,
      refreshAuth: vi.fn(),
    });

    render(
      <PaywallGate isPremium={false}>
        <div>Free content</div>
      </PaywallGate>
    );

    expect(screen.getByText('Free content')).toBeInTheDocument();
  });

  it('should show content when user has active PRO subscription', () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 'user_123',
        email: 'test@example.com',
        createdAt: '2024-01-01',
      },
      subscription: { id: 'sub_123', plan: 'PRO', status: 'ACTIVE' },
      isLoading: false,
      refreshAuth: vi.fn(),
    });

    render(
      <PaywallGate isPremium={true} requiredPlan="PRO">
        <div>Premium content</div>
      </PaywallGate>
    );

    expect(screen.getAllByText('Premium content')[0]).toBeInTheDocument();
  });

  it('should show content when user has PLANNER subscription for PRO content', () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 'user_123',
        email: 'test@example.com',
        createdAt: '2024-01-01',
      },
      subscription: { id: 'sub_123', plan: 'PLANNER', status: 'ACTIVE' },
      isLoading: false,
      refreshAuth: vi.fn(),
    });

    render(
      <PaywallGate isPremium={true} requiredPlan="PRO">
        <div>Premium content</div>
      </PaywallGate>
    );

    expect(screen.getAllByText('Premium content')[0]).toBeInTheDocument();
  });

  it('should show paywall when user has no subscription', () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 'user_123',
        email: 'test@example.com',
        createdAt: '2024-01-01',
      },
      subscription: null,
      isLoading: false,
      refreshAuth: vi.fn(),
    });

    render(
      <PaywallGate isPremium={true}>
        <div>Premium content</div>
      </PaywallGate>
    );

    expect(
      screen.getAllByRole('heading', { name: 'Premium Content' })[0]
    ).toBeInTheDocument();
    expect(
      screen.getByText('Unlock detailed data and advanced features')
    ).toBeInTheDocument();
    // pick the specific CTA by its text and assert href
    const firstCta = screen
      .getByText('Upgrade to Pro - $9.99/month')
      .closest('a');
    expect(firstCta).toHaveAttribute('href', '/subscribe');
  });

  it('should show paywall when user has inactive subscription', () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 'user_123',
        email: 'test@example.com',
        createdAt: '2024-01-01',
      },
      subscription: { id: 'sub_123', plan: 'PRO', status: 'CANCELED' },
      isLoading: false,
      refreshAuth: vi.fn(),
    });

    render(
      <PaywallGate isPremium={true}>
        <div>Premium content</div>
      </PaywallGate>
    );

    expect(
      screen.getAllByRole('heading', { name: 'Premium Content' })[0]
    ).toBeInTheDocument();
  });

  it('should show login prompt when user is not authenticated', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      subscription: null,
      isLoading: false,
      refreshAuth: vi.fn(),
    });

    render(
      <PaywallGate isPremium={true}>
        <div>Premium content</div>
      </PaywallGate>
    );

    const cta = screen
      .getByText('Sign Up & Subscribe - $9.99/month')
      .closest('a');
    expect(cta).toHaveAttribute('href', '/auth/login?redirect=/subscribe');
  });

  it('should use custom title and description', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      subscription: null,
      isLoading: false,
      refreshAuth: vi.fn(),
    });

    render(
      <PaywallGate
        isPremium={true}
        title="Custom Title"
        description="Custom description"
      >
        <div>Premium content</div>
      </PaywallGate>
    );

    expect(screen.getByText('Custom Title')).toBeInTheDocument();
    expect(screen.getByText('Custom description')).toBeInTheDocument();
  });

  it('should show preview content when provided', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      subscription: null,
      isLoading: false,
      refreshAuth: vi.fn(),
    });

    render(
      <PaywallGate isPremium={true} previewContent={<div>Preview content</div>}>
        <div>Premium content</div>
      </PaywallGate>
    );

    expect(screen.getByText('Preview content')).toBeInTheDocument();
    expect(
      screen.getAllByRole('heading', { name: 'Premium Content' })[0]
    ).toBeInTheDocument();
  });

  it('should show correct pricing for PLANNER plan', () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 'user_123',
        email: 'test@example.com',
        createdAt: '2024-01-01',
      },
      subscription: null,
      isLoading: false,
      refreshAuth: vi.fn(),
    });

    render(
      <PaywallGate isPremium={true} requiredPlan="PLANNER">
        <div>Premium content</div>
      </PaywallGate>
    );

    expect(
      screen.getByText(/Upgrade to Trip Planner - \$19\.99\/month/)
    ).toBeInTheDocument();
  });

  it('should show sign in link for authenticated users', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      subscription: null,
      isLoading: false,
      refreshAuth: vi.fn(),
    });

    render(
      <PaywallGate isPremium={true}>
        <div>Premium content</div>
      </PaywallGate>
    );

    const signIn = screen.getAllByText('Sign in')[0]!;
    expect(signIn).toBeInTheDocument();
    expect(signIn.closest('a')).toHaveAttribute('href', '/auth/login');
  });

  it('should show all premium features in paywall', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      subscription: null,
      isLoading: false,
      refreshAuth: vi.fn(),
    });

    render(
      <PaywallGate isPremium={true}>
        <div>Premium content</div>
      </PaywallGate>
    );

    expect(
      screen.getAllByText('Detailed pricing data for all dropzones')[0]
    ).toBeInTheDocument();
    expect(
      screen.getAllByText('7-day weather forecasts')[0]
    ).toBeInTheDocument();
    expect(
      screen.getAllByText('Currency conversion & cost calculator')[0]
    ).toBeInTheDocument();
    expect(
      screen.getAllByText('Advanced filtering & saved searches')[0]
    ).toBeInTheDocument();
  });

  it('should handle edge case where user has PRO but content requires PLANNER', () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 'user_123',
        email: 'test@example.com',
        createdAt: '2024-01-01',
      },
      subscription: { id: 'sub_123', plan: 'PRO', status: 'ACTIVE' },
      isLoading: false,
      refreshAuth: vi.fn(),
    });

    render(
      <PaywallGate isPremium={true} requiredPlan="PLANNER">
        <div>Planner-only content</div>
      </PaywallGate>
    );

    // Should show paywall because PRO doesn't have access to PLANNER content
    expect(
      screen.getAllByRole('heading', { name: 'Premium Content' })[0]
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole('link', {
        name: 'Upgrade to Trip Planner - $19.99/month',
      })[0]
    ).toBeInTheDocument();
  });

  it('should show cancel anytime message', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      subscription: null,
      isLoading: false,
      refreshAuth: vi.fn(),
    });

    render(
      <PaywallGate isPremium={true}>
        <div>Premium content</div>
      </PaywallGate>
    );

    expect(
      screen.getAllByText('Cancel anytime • 7-day free trial')[0]
    ).toBeInTheDocument();
  });
});
