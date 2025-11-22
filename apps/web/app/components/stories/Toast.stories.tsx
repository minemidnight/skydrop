import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '@skydrop/ui';
import {
  Toast,
  ToastAction,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from '@skydrop/ui';

const meta: Meta<typeof Toast> = {
  title: 'UI/Toast',
  component: Toast,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <ToastProvider>
        <Story />
        <ToastViewport />
      </ToastProvider>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Toast open>
      <ToastTitle>Toast Notification</ToastTitle>
      <ToastDescription>This is a toast message.</ToastDescription>
    </Toast>
  ),
};

export const WithAction: Story = {
  render: () => (
    <Toast open>
      <div className="grid gap-1">
        <ToastTitle>Undo Action</ToastTitle>
        <ToastDescription>Your changes have been saved.</ToastDescription>
      </div>
      <ToastAction altText="Undo">Undo</ToastAction>
    </Toast>
  ),
};

export const Destructive: Story = {
  render: () => (
    <Toast open variant="destructive">
      <ToastTitle>Error</ToastTitle>
      <ToastDescription>Something went wrong. Please try again.</ToastDescription>
    </Toast>
  ),
};

export const Success: Story = {
  render: () => (
    <Toast open className="bg-green-50 border-green-200">
      <div className="flex gap-2">
        <span className="text-green-600">✓</span>
        <div className="grid gap-1">
          <ToastTitle className="text-green-900">Success!</ToastTitle>
          <ToastDescription className="text-green-700">
            Your dropzone has been saved.
          </ToastDescription>
        </div>
      </div>
    </Toast>
  ),
};

export const ToastDemo: Story = {
  render: function ToastDemoComponent() {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-muted-foreground">
          Toast notifications appear in the bottom-right corner.
        </p>
        <div className="flex gap-2">
          <Button variant="outline">Show Toast</Button>
          <Button variant="destructive">Show Error</Button>
        </div>
        <Toast open>
          <ToastTitle>Scheduled: Meeting</ToastTitle>
          <ToastDescription>
            Friday, February 10, 2024 at 5:57 PM
          </ToastDescription>
        </Toast>
      </div>
    );
  },
};

export const MultipleToasts: Story = {
  render: () => (
    <div className="space-y-2">
      <Toast open>
        <ToastTitle>First Toast</ToastTitle>
        <ToastDescription>This is the first notification.</ToastDescription>
      </Toast>
      <Toast open>
        <ToastTitle>Second Toast</ToastTitle>
        <ToastDescription>This is the second notification.</ToastDescription>
      </Toast>
      <Toast open variant="destructive">
        <ToastTitle>Third Toast</ToastTitle>
        <ToastDescription>This is an error notification.</ToastDescription>
      </Toast>
    </div>
  ),
};
