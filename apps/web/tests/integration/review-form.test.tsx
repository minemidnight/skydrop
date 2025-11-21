import { Toaster } from '@skydrop/ui';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';

import { ReviewForm } from '~/components/ReviewForm';

const buildRouter = (
  actionImpl: (args: { request: Request }) => Promise<unknown> | unknown
) => {
  const routes = [
    {
      path: '/',
      element: <ReviewForm dropzoneId="dz_test" />,
    },
    {
      path: '/action/create-review',
      action: actionImpl,
    },
  ];

  return createMemoryRouter(routes, { initialEntries: ['/'] });
};

describe('ReviewForm', () => {
  it('surfaces field-level errors returned by the action', async () => {
    const action = vi.fn(async () => {
      return Response.json({
        error: 'Invalid submission.',
        fieldErrors: {
          rating: ['Rating must be between 1 and 5.'],
          content: ['Your review must be at least 10 characters long.'],
        },
      });
    });

    const router = buildRouter(action);
    const user = userEvent.setup();

    render(
      <>
        <RouterProvider router={router} />
        <Toaster />
      </>
    );

    // Use valid rating value (within 1-5 range) to pass HTML5 validation
    // The action will still return field errors regardless of input
    await user.type(screen.getByLabelText(/rating/i), '3');
    await user.type(screen.getByLabelText(/your review/i), 'Short');

    await user.click(screen.getByRole('button', { name: /submit review/i }));

    await waitFor(
      () => {
        expect(screen.getByText('Rating must be between 1 and 5.')).toBeVisible();
        expect(
          screen.getByText('Your review must be at least 10 characters long.')
        ).toBeVisible();
      },
      { timeout: 5000 }
    );

    expect(action).toHaveBeenCalledTimes(1);
  });

  it('shows optimistic feedback while the submission is pending', async () => {
    let resolveAction: ((value: unknown) => void) | undefined;
    const action = vi.fn(
      () =>
        new Promise(resolve => {
          resolveAction = resolve;
        })
    );

    const router = buildRouter(action);
    const user = userEvent.setup();

    render(
      <>
        <RouterProvider router={router} />
        <Toaster />
      </>
    );

    await user.type(screen.getByLabelText(/rating/i), '5');
    await user.type(
      screen.getByLabelText(/your review/i),
      'Fantastic team and safe aircraft.'
    );

    await user.click(screen.getByRole('button', { name: /submit review/i }));

    await waitFor(() => {
      expect(
        screen.getByText('Sending your review for moderation...')
      ).toBeVisible();
    });

    resolveAction?.(Response.json({ success: true }));

    await waitFor(() => {
      expect(
        screen.queryByText('Sending your review for moderation...')
      ).not.toBeInTheDocument();
    });
  });
});
