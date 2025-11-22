import type { Meta, StoryObj } from '@storybook/react';
import { expect, within } from '@storybook/test';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from '@skydrop/ui';
import { Badge } from '@skydrop/ui';
import { Button } from '@skydrop/ui';

const meta: Meta<typeof Table> = {
  title: 'UI/Table',
  component: Table,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

const dropzones = [
  { id: 1, name: 'Aurora Skydiving', country: 'USA', price: 299, status: 'Active' },
  { id: 2, name: 'Blue Horizon', country: 'USA', price: 279, status: 'Active' },
  { id: 3, name: 'Sky High Adventures', country: 'UK', price: 250, status: 'Pending' },
  { id: 4, name: 'Freefall Paradise', country: 'Spain', price: 220, status: 'Active' },
  { id: 5, name: 'Cloud Nine DZ', country: 'Australia', price: 320, status: 'Inactive' },
];

export const Default: Story = {
  render: () => (
    <Table>
      <TableCaption>A list of dropzones.</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[100px]">ID</TableHead>
          <TableHead>Name</TableHead>
          <TableHead>Country</TableHead>
          <TableHead className="text-right">Price</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {dropzones.map((dz) => (
          <TableRow key={dz.id}>
            <TableCell className="font-medium">{dz.id}</TableCell>
            <TableCell>{dz.name}</TableCell>
            <TableCell>{dz.country}</TableCell>
            <TableCell className="text-right">${dz.price}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Aurora Skydiving')).toBeInTheDocument();
    await expect(canvas.getByText('$299')).toBeInTheDocument();
  },
};

export const WithFooter: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Country</TableHead>
          <TableHead className="text-right">Price</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {dropzones.map((dz) => (
          <TableRow key={dz.id}>
            <TableCell>{dz.name}</TableCell>
            <TableCell>{dz.country}</TableCell>
            <TableCell className="text-right">${dz.price}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={2}>Total</TableCell>
          <TableCell className="text-right">
            ${dropzones.reduce((sum, dz) => sum + dz.price, 0)}
          </TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  ),
};

export const WithStatus: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Country</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {dropzones.map((dz) => (
          <TableRow key={dz.id}>
            <TableCell className="font-medium">{dz.name}</TableCell>
            <TableCell>{dz.country}</TableCell>
            <TableCell>
              <Badge
                variant={
                  dz.status === 'Active'
                    ? 'default'
                    : dz.status === 'Pending'
                    ? 'secondary'
                    : 'destructive'
                }
              >
                {dz.status}
              </Badge>
            </TableCell>
            <TableCell className="text-right">
              <Button variant="ghost" size="sm">
                View
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};

export const Striped: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Country</TableHead>
          <TableHead className="text-right">Price</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {dropzones.map((dz, index) => (
          <TableRow key={dz.id} className={index % 2 === 0 ? 'bg-muted/50' : ''}>
            <TableCell>{dz.name}</TableCell>
            <TableCell>{dz.country}</TableCell>
            <TableCell className="text-right">${dz.price}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};

export const HoverRows: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Country</TableHead>
          <TableHead className="text-right">Price</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {dropzones.map((dz) => (
          <TableRow key={dz.id} className="hover:bg-muted/50 cursor-pointer">
            <TableCell>{dz.name}</TableCell>
            <TableCell>{dz.country}</TableCell>
            <TableCell className="text-right">${dz.price}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};

export const EmptyState: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Country</TableHead>
          <TableHead className="text-right">Price</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell colSpan={3} className="h-24 text-center">
            No dropzones found.
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
};
