import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, within } from '@storybook/test';
import { MemoryRouter } from 'react-router-dom';
import { SearchFilters } from '../SearchFilters';

const meta: Meta<typeof SearchFilters> = {
  title: 'Components/SearchFilters',
  component: SearchFilters,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <MemoryRouter initialEntries={['/']}>
        <div className="max-w-4xl">
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByLabelText(/search/i)).toBeInTheDocument();
    await expect(canvas.getByLabelText(/max tandem price/i)).toBeInTheDocument();
    await expect(canvas.getByLabelText(/aff program/i)).toBeInTheDocument();
  },
};

export const WithSearchQuery: Story = {
  decorators: [
    (Story) => (
      <MemoryRouter initialEntries={['/?q=California']}>
        <div className="max-w-4xl">
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
};

export const WithFiltersActive: Story = {
  decorators: [
    (Story) => (
      <MemoryRouter initialEntries={['/?q=Texas&maxPrice=300&hasAff=true']}>
        <div className="max-w-4xl">
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/clear filters/i)).toBeInTheDocument();
  },
};

export const SearchInteraction: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const searchInput = canvas.getByPlaceholderText(/name, city, or region/i);
    await userEvent.type(searchInput, 'Los Angeles');
    await expect(searchInput).toHaveValue('Los Angeles');
  },
};

export const PriceFilterInteraction: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const priceInput = canvas.getByPlaceholderText(/e.g., 300/i);
    await userEvent.type(priceInput, '250');
    await expect(priceInput).toHaveValue(250);
  },
};

export const ToggleSwitches: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const affSwitch = canvas.getByRole('switch', { name: /aff program/i });
    await userEvent.click(affSwitch);
    await expect(affSwitch).toHaveAttribute('data-state', 'checked');

    const yearRoundSwitch = canvas.getByRole('switch', { name: /open year-round/i });
    await userEvent.click(yearRoundSwitch);
    await expect(yearRoundSwitch).toHaveAttribute('data-state', 'checked');
  },
};

export const MobileView: Story = {
  parameters: {
    viewport: { defaultViewport: 'mobile' },
  },
};

export const TabletView: Story = {
  parameters: {
    viewport: { defaultViewport: 'tablet' },
  },
};
