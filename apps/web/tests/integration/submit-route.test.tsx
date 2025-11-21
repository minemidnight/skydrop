import { Toaster } from '@skydrop/ui';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';

import SubmitPage from '~/routes/submit';

describe('Submit Dropzone Page', () => {
  const renderSubmitPage = async (actionResponse: unknown = null) => {
    const routes = [
      {
        path: '/submit',
        element: <SubmitPage />,
        action: async () => {
          // Return a Response object like the real action does
          return Response.json(actionResponse);
        },
      },
    ];
    const router = createMemoryRouter(routes, { initialEntries: ['/submit'] });
    render(
      <>
        <RouterProvider router={router} />
        <Toaster />
      </>
    );
    return { user: userEvent.setup(), router };
  };

  it('should display validation errors for required fields', async () => {
    const actionResponse = {
      error: 'Invalid submission.',
      fieldErrors: { name: { _errors: ['Name is required'] } },
    };
    const { user } = await renderSubmitPage(actionResponse);

    // Fill required fields to allow form submission (browser validation)
    await user.type(screen.getByLabelText(/dropzone name/i), 'AB'); // Too short - action returns error
    await user.type(screen.getByLabelText(/country/i), 'USA');
    await user.type(screen.getByLabelText(/your email/i), 'test@example.com');

    const submitButton = screen.getByRole('button', {
      name: /submit dropzone/i,
    });
    await user.click(submitButton);

    await waitFor(
      () => {
        expect(screen.getByText('Name is required')).toBeInTheDocument();
      },
      { timeout: 5000 }
    );
  });

  it('should show a success message after a valid submission', async () => {
    const actionResponse = { success: true };
    const { user } = await renderSubmitPage(actionResponse);

    await user.type(screen.getByLabelText(/dropzone name/i), 'Test DZ');
    await user.type(screen.getByLabelText(/country/i), 'USA');
    await user.type(screen.getByLabelText(/your email/i), 'test@example.com');

    const submitButton = screen.getByRole('button', {
      name: /submit dropzone/i,
    });
    await user.click(submitButton);

    await waitFor(
      () => {
        expect(screen.getByText('Submission Received!')).toBeInTheDocument();
      },
      { timeout: 5000 }
    );
  });
});
