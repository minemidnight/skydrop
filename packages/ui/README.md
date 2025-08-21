# `@repo/ui`

This package contains the core UI components for the SkyDrop application.

## Design System

Our design system is built on top of Tailwind CSS and shadcn/ui. It is designed to be flexible,
consistent, and easy to use.

### Colors

Our color palette is defined in `src/styles.css`. It includes a set of base colors for light and
dark mode, as well as a set of primary, secondary, and destructive colors.

### Typography

Our typography is defined in `src/styles.css`. We use a modern, sans-serif font stack that is easy
to read and looks great on all devices.

### Components

Our components are located in `src/components/ui`. They are built to be accessible, composable, and
easy to style.

## Usage

To use a component from this package, simply import it and use it in your code:

```tsx
import { Button } from '@repo/ui/components/ui/button';

export default function MyComponent() {
  return <Button>Click me</Button>;
}
```
