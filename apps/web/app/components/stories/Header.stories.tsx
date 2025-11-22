import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, within } from '@storybook/test';
import { MemoryRouter } from 'react-router-dom';

// Mock Header component for Storybook (avoids hook dependencies)
function MockHeader({
  isLoggedIn = false,
  userName = 'John Doe',
  userEmail = 'john@example.com',
  isAdmin = false,
}: {
  isLoggedIn?: boolean;
  userName?: string;
  userEmail?: string;
  isAdmin?: boolean;
}) {
  return (
    <header className="bg-white shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center py-4">
          <div className="flex items-center">
            <a href="/" className="text-2xl font-bold text-gray-900">
              SkyDrop
            </a>
          </div>
          <nav className="hidden md:flex items-center space-x-8">
            <a href="/" className="text-gray-500 hover:text-gray-900">
              Explore
            </a>

            <button className="flex items-center text-gray-500 hover:text-gray-900">
              Locations
              <svg className="h-4 w-4 ml-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            <a href="/for-dropzones" className="text-gray-500 hover:text-gray-900">
              For Dropzones
            </a>

            <div className="flex items-center space-x-4">
              {isLoggedIn ? (
                <div className="relative">
                  <button
                    className="flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground"
                    aria-label="User menu"
                  >
                    {userName.charAt(0).toUpperCase()}
                  </button>
                </div>
              ) : (
                <a
                  href="/login"
                  className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90"
                >
                  Login
                </a>
              )}
            </div>
          </nav>
          <div className="md:hidden">
            <button
              type="button"
              className="p-2 rounded-md text-gray-400 hover:text-gray-500"
              aria-label="Open menu"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

const meta: Meta<typeof MockHeader> = {
  title: 'Components/Header',
  component: MockHeader,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <MemoryRouter initialEntries={['/']}>
        <Story />
      </MemoryRouter>
    ),
  ],
  parameters: {
    layout: 'fullscreen',
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const LoggedOut: Story = {
  args: {
    isLoggedIn: false,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('SkyDrop')).toBeInTheDocument();
    await expect(canvas.getByRole('link', { name: /login/i })).toBeInTheDocument();
  },
};

export const LoggedIn: Story = {
  args: {
    isLoggedIn: true,
    userName: 'John Doe',
    userEmail: 'john@example.com',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: /user menu/i })).toBeInTheDocument();
  },
};

export const AdminUser: Story = {
  args: {
    isLoggedIn: true,
    userName: 'Admin User',
    userEmail: 'admin@skydrop.com',
    isAdmin: true,
  },
};

export const NavigationLinks: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Explore')).toBeInTheDocument();
    await expect(canvas.getByText('Locations')).toBeInTheDocument();
    await expect(canvas.getByText('For Dropzones')).toBeInTheDocument();
  },
};

export const LocationsDropdown: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const locationsButton = canvas.getByText('Locations');
    await userEvent.click(locationsButton);
  },
};

export const MobileView: Story = {
  parameters: {
    viewport: { defaultViewport: 'mobile' },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: /open menu/i })).toBeInTheDocument();
  },
};

export const TabletView: Story = {
  parameters: {
    viewport: { defaultViewport: 'tablet' },
  },
};

export const ActiveLink: Story = {
  decorators: [
    (Story) => (
      <MemoryRouter initialEntries={['/for-dropzones']}>
        <Story />
      </MemoryRouter>
    ),
  ],
};
