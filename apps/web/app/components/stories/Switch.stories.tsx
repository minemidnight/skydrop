import type { Meta, StoryObj } from '@storybook/react';
import { expect, fn, userEvent, within } from '@storybook/test';
import { useState } from 'react';
import { Switch } from '@skydrop/ui';
import { Label } from '@skydrop/ui';

const meta: Meta<typeof Switch> = {
  title: 'UI/Switch',
  component: Switch,
  tags: ['autodocs'],
  argTypes: {
    disabled: { control: 'boolean' },
    checked: { control: 'boolean' },
  },
  args: {
    onCheckedChange: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const switchEl = canvas.getByRole('switch');
    await userEvent.click(switchEl);
    await expect(args.onCheckedChange).toHaveBeenCalledWith(true);
  },
};

export const Checked: Story = {
  args: {
    checked: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const switchEl = canvas.getByRole('switch');
    await expect(switchEl).toHaveAttribute('data-state', 'checked');
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const switchEl = canvas.getByRole('switch');
    await expect(switchEl).toBeDisabled();
  },
};

export const DisabledChecked: Story = {
  args: {
    disabled: true,
    checked: true,
  },
};

export const WithLabel: Story = {
  render: () => (
    <div className="flex items-center space-x-2">
      <Switch id="airplane-mode" />
      <Label htmlFor="airplane-mode">Airplane Mode</Label>
    </div>
  ),
};

export const WithLabelDescription: Story = {
  render: () => (
    <div className="flex items-center justify-between w-[300px]">
      <div className="space-y-0.5">
        <Label htmlFor="marketing">Marketing emails</Label>
        <p className="text-sm text-muted-foreground">
          Receive emails about new products, features, and more.
        </p>
      </div>
      <Switch id="marketing" />
    </div>
  ),
};

export const Controlled: Story = {
  render: function ControlledSwitch() {
    const [checked, setChecked] = useState(false);
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center space-x-2">
          <Switch
            id="controlled"
            checked={checked}
            onCheckedChange={setChecked}
          />
          <Label htmlFor="controlled">Controlled Switch</Label>
        </div>
        <p className="text-sm text-muted-foreground">
          Current state: {checked ? 'ON' : 'OFF'}
        </p>
      </div>
    );
  },
};

export const SettingsForm: Story = {
  render: function SettingsForm() {
    const [settings, setSettings] = useState({
      notifications: true,
      marketing: false,
      security: true,
    });

    return (
      <div className="w-[400px] space-y-6">
        <div className="space-y-4">
          <h4 className="text-sm font-medium">Email Notifications</h4>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="notifications">Push notifications</Label>
              <p className="text-sm text-muted-foreground">
                Receive push notifications on your device.
              </p>
            </div>
            <Switch
              id="notifications"
              checked={settings.notifications}
              onCheckedChange={(checked) =>
                setSettings((s) => ({ ...s, notifications: checked }))
              }
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="marketing-setting">Marketing emails</Label>
              <p className="text-sm text-muted-foreground">
                Receive emails about new features.
              </p>
            </div>
            <Switch
              id="marketing-setting"
              checked={settings.marketing}
              onCheckedChange={(checked) =>
                setSettings((s) => ({ ...s, marketing: checked }))
              }
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="security-setting">Security alerts</Label>
              <p className="text-sm text-muted-foreground">
                Receive alerts about your account.
              </p>
            </div>
            <Switch
              id="security-setting"
              checked={settings.security}
              onCheckedChange={(checked) =>
                setSettings((s) => ({ ...s, security: checked }))
              }
            />
          </div>
        </div>
      </div>
    );
  },
};

export const KeyboardInteraction: Story = {
  render: () => (
    <div className="flex items-center space-x-2">
      <Switch id="keyboard-test" />
      <Label htmlFor="keyboard-test">Press Space to toggle</Label>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const switchEl = canvas.getByRole('switch');
    await switchEl.focus();
    await expect(switchEl).toHaveFocus();
    await userEvent.keyboard(' ');
    await expect(switchEl).toHaveAttribute('data-state', 'checked');
    await userEvent.keyboard(' ');
    await expect(switchEl).toHaveAttribute('data-state', 'unchecked');
  },
};
