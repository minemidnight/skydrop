import type { Meta, StoryObj } from '@storybook/react';
import { expect, within } from '@storybook/test';
import { CheckCircle, XCircle, AlertCircle, Clock } from 'lucide-react';
import { Badge } from '@skydrop/ui';

const meta: Meta<typeof Badge> = {
  title: 'UI/Badge',
  component: Badge,
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'secondary', 'destructive', 'outline'],
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    children: 'Badge',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Badge')).toBeInTheDocument();
  },
};

export const Secondary: Story = {
  args: {
    children: 'Secondary',
    variant: 'secondary',
  },
};

export const Destructive: Story = {
  args: {
    children: 'Destructive',
    variant: 'destructive',
  },
};

export const Outline: Story = {
  args: {
    children: 'Outline',
    variant: 'outline',
  },
};

export const WithIcon: Story = {
  render: () => (
    <div className="flex gap-2">
      <Badge variant="default">
        <CheckCircle className="h-3 w-3 mr-1" />
        Approved
      </Badge>
      <Badge variant="destructive">
        <XCircle className="h-3 w-3 mr-1" />
        Rejected
      </Badge>
      <Badge variant="secondary">
        <AlertCircle className="h-3 w-3 mr-1" />
        Warning
      </Badge>
      <Badge variant="outline">
        <Clock className="h-3 w-3 mr-1" />
        Pending
      </Badge>
    </div>
  ),
};

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Badge variant="default">Default</Badge>
      <Badge variant="secondary">Secondary</Badge>
      <Badge variant="destructive">Destructive</Badge>
      <Badge variant="outline">Outline</Badge>
    </div>
  ),
};

export const StatusBadges: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Badge className="bg-green-500 hover:bg-green-600">Active</Badge>
      <Badge className="bg-yellow-500 hover:bg-yellow-600">Pending</Badge>
      <Badge className="bg-red-500 hover:bg-red-600">Inactive</Badge>
      <Badge className="bg-blue-500 hover:bg-blue-600">Processing</Badge>
    </div>
  ),
};

export const InContext: Story = {
  render: () => (
    <div className="p-4 border rounded-lg">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Aurora Skydiving Center</h3>
        <Badge variant="secondary">
          <CheckCircle className="h-3 w-3 mr-1 text-green-500" />
          Verified
        </Badge>
      </div>
      <p className="text-sm text-muted-foreground mt-2">
        California, United States
      </p>
      <div className="flex gap-2 mt-3">
        <Badge variant="outline">AFF Program</Badge>
        <Badge variant="outline">Year-Round</Badge>
        <Badge variant="outline">Indoor Tunnel</Badge>
      </div>
    </div>
  ),
};
