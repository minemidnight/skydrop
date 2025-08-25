import { describe, it, expect } from 'vitest';
import * as UIExports from './index';

describe('UI Package Exports', () => {
  it('exports Button components', () => {
    expect(UIExports.Button).toBeDefined();
    expect(UIExports.buttonVariants).toBeDefined();
  });

  it('exports Card components', () => {
    expect(UIExports.Card).toBeDefined();
    expect(UIExports.CardHeader).toBeDefined();
    expect(UIExports.CardTitle).toBeDefined();
    expect(UIExports.CardDescription).toBeDefined();
    expect(UIExports.CardContent).toBeDefined();
    expect(UIExports.CardFooter).toBeDefined();
  });

  it('exports Input component', () => {
    expect(UIExports.Input).toBeDefined();
  });

  it('exports Label component', () => {
    expect(UIExports.Label).toBeDefined();
  });

  it('exports Textarea component', () => {
    expect(UIExports.Textarea).toBeDefined();
  });

  it('exports Badge components', () => {
    expect(UIExports.Badge).toBeDefined();
    expect(UIExports.badgeVariants).toBeDefined();
  });

  it('exports Table components', () => {
    expect(UIExports.Table).toBeDefined();
    expect(UIExports.TableHeader).toBeDefined();
    expect(UIExports.TableBody).toBeDefined();
    expect(UIExports.TableFooter).toBeDefined();
    expect(UIExports.TableHead).toBeDefined();
    expect(UIExports.TableRow).toBeDefined();
    expect(UIExports.TableCell).toBeDefined();
    expect(UIExports.TableCaption).toBeDefined();
  });

  it('exports utility functions', () => {
    expect(UIExports.cn).toBeDefined();
    expect(typeof UIExports.cn).toBe('function');
  });

  it('exports toast-related components and hooks', () => {
    expect(UIExports.Toast).toBeDefined();
    expect(UIExports.ToastProvider).toBeDefined();
    expect(UIExports.ToastViewport).toBeDefined();
    expect(UIExports.ToastAction).toBeDefined();
    expect(UIExports.ToastClose).toBeDefined();
    expect(UIExports.ToastTitle).toBeDefined();
    expect(UIExports.ToastDescription).toBeDefined();
    expect(UIExports.Toaster).toBeDefined();
    expect(UIExports.useToast).toBeDefined();
    expect(UIExports.toast).toBeDefined();
  });

  it('has consistent export structure', () => {
    // Ensure all exports are defined (no undefined exports)
    const exportKeys = Object.keys(UIExports);
    expect(exportKeys.length).toBeGreaterThan(0);

    exportKeys.forEach(key => {
      expect(UIExports[key as keyof typeof UIExports]).toBeDefined();
    });
  });
});
