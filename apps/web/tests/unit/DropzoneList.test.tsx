import { render, screen, act } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';

import { createMockDropzone, mockFetch } from '@/test-utils';

import { AuthProvider } from '~/lib/auth';
import { DropzoneList } from '~/components/DropzoneList';

const mockDropzones = [
  createMockDropzone({ id: 'dz1', name: 'Skydive Alpha' }),
  createMockDropzone({ id: 'dz2', name: 'Skydive Bravo' }),
];

const routes = (dropzones: typeof mockDropzones, savedIds: string[]) => [
  {
    path: '/',
    element: (
      <AuthProvider>
        <DropzoneList dropzones={dropzones} savedDropzoneIds={savedIds} />
      </AuthProvider>
    ),
  },
  {
    path: '/action/toggle-saved',
    action: () => null,
  },
];

describe('DropzoneList', () => {
  beforeEach(() => {
    mockFetch({ user: { id: '1', name: 'Test User' } });
  });

  it('renders a list of dropzones when provided', async () => {
    const router = createMemoryRouter(routes(mockDropzones, ['dz1']), {
      initialEntries: ['/'],
    });

    await act(async () => {
      render(<RouterProvider router={router} />);
    });

    expect(screen.getByText('Found 2 dropzones')).toBeInTheDocument();
    expect(screen.getByText('Skydive Alpha')).toBeInTheDocument();
    expect(screen.getByText('Skydive Bravo')).toBeInTheDocument();
  });

  it('renders a message when no dropzones are provided', async () => {
    const router = createMemoryRouter(routes([], []), {
      initialEntries: ['/'],
    });

    await act(async () => {
      render(<RouterProvider router={router} />);
    });

    expect(
      screen.getByText('No dropzones found', { exact: false })
    ).toBeInTheDocument();
  });
});
