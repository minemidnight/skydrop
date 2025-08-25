import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
} from './table';

describe('Table Components', () => {
  describe('Table', () => {
    it('renders with default props', () => {
      render(
        <Table data-testid="table">
          <tbody>
            <tr>
              <td>Cell</td>
            </tr>
          </tbody>
        </Table>
      );

      const table = screen.getByTestId('table');
      expect(table).toBeInTheDocument();
      expect(table).toHaveClass('w-full', 'caption-bottom', 'text-sm');

      // Check wrapper div
      const wrapper = table.parentElement;
      expect(wrapper).toHaveClass('relative', 'w-full', 'overflow-auto');
    });

    it('applies custom className', () => {
      render(
        <Table className="custom-table" data-testid="table">
          <tbody>
            <tr>
              <td>Cell</td>
            </tr>
          </tbody>
        </Table>
      );

      const table = screen.getByTestId('table');
      expect(table).toHaveClass('custom-table');
    });

    it('forwards ref correctly', () => {
      let tableRef: HTMLTableElement | null = null;

      render(
        <Table
          ref={ref => {
            tableRef = ref;
          }}
        >
          <tbody>
            <tr>
              <td>Cell</td>
            </tr>
          </tbody>
        </Table>
      );

      expect(tableRef).toBeInstanceOf(HTMLTableElement);
    });

    it('has correct display name', () => {
      expect(Table.displayName).toBe('Table');
    });
  });

  describe('TableHeader', () => {
    it('renders as thead element', () => {
      render(
        <table>
          <TableHeader data-testid="table-header">
            <tr>
              <th>Header</th>
            </tr>
          </TableHeader>
        </table>
      );

      const header = screen.getByTestId('table-header');
      expect(header).toBeInTheDocument();
      expect(header.tagName).toBe('THEAD');
      expect(header).toHaveClass('[&_tr]:border-b');
    });

    it('applies custom className', () => {
      render(
        <table>
          <TableHeader className="custom-header" data-testid="header">
            <tr>
              <th>Header</th>
            </tr>
          </TableHeader>
        </table>
      );

      const header = screen.getByTestId('header');
      expect(header).toHaveClass('custom-header');
    });

    it('has correct display name', () => {
      expect(TableHeader.displayName).toBe('TableHeader');
    });
  });

  describe('TableBody', () => {
    it('renders as tbody element', () => {
      render(
        <table>
          <TableBody data-testid="table-body">
            <tr>
              <td>Body</td>
            </tr>
          </TableBody>
        </table>
      );

      const body = screen.getByTestId('table-body');
      expect(body).toBeInTheDocument();
      expect(body.tagName).toBe('TBODY');
      expect(body).toHaveClass('[&_tr:last-child]:border-0');
    });

    it('has correct display name', () => {
      expect(TableBody.displayName).toBe('TableBody');
    });
  });

  describe('TableFooter', () => {
    it('renders as tfoot element', () => {
      render(
        <table>
          <TableFooter data-testid="table-footer">
            <tr>
              <td>Footer</td>
            </tr>
          </TableFooter>
        </table>
      );

      const footer = screen.getByTestId('table-footer');
      expect(footer).toBeInTheDocument();
      expect(footer.tagName).toBe('TFOOT');
      expect(footer).toHaveClass('border-t', 'bg-muted/50', 'font-medium');
    });

    it('has correct display name', () => {
      expect(TableFooter.displayName).toBe('TableFooter');
    });
  });

  describe('TableRow', () => {
    it('renders as tr element', () => {
      render(
        <table>
          <tbody>
            <TableRow data-testid="table-row">
              <td>Row</td>
            </TableRow>
          </tbody>
        </table>
      );

      const row = screen.getByTestId('table-row');
      expect(row).toBeInTheDocument();
      expect(row.tagName).toBe('TR');
      expect(row).toHaveClass(
        'border-b',
        'transition-colors',
        'hover:bg-muted/50'
      );
    });

    it('supports selected state', () => {
      render(
        <table>
          <tbody>
            <TableRow data-state="selected" data-testid="selected-row">
              <td>Selected Row</td>
            </TableRow>
          </tbody>
        </table>
      );

      const row = screen.getByTestId('selected-row');
      expect(row).toHaveClass('data-[state=selected]:bg-muted');
    });

    it('has correct display name', () => {
      expect(TableRow.displayName).toBe('TableRow');
    });
  });

  describe('TableHead', () => {
    it('renders as th element', () => {
      render(
        <table>
          <thead>
            <tr>
              <TableHead data-testid="table-head">Header Cell</TableHead>
            </tr>
          </thead>
        </table>
      );

      const head = screen.getByTestId('table-head');
      expect(head).toBeInTheDocument();
      expect(head.tagName).toBe('TH');
      expect(head).toHaveClass(
        'h-12',
        'px-4',
        'text-left',
        'align-middle',
        'font-medium'
      );
    });

    it('has checkbox-specific styling', () => {
      render(
        <table>
          <thead>
            <tr>
              <TableHead data-testid="checkbox-head">
                <input type="checkbox" role="checkbox" />
              </TableHead>
            </tr>
          </thead>
        </table>
      );

      const head = screen.getByTestId('checkbox-head');
      expect(head).toHaveClass('[&:has([role=checkbox])]:pr-0');
    });

    it('has correct display name', () => {
      expect(TableHead.displayName).toBe('TableHead');
    });
  });

  describe('TableCell', () => {
    it('renders as td element', () => {
      render(
        <table>
          <tbody>
            <tr>
              <TableCell data-testid="table-cell">Cell Content</TableCell>
            </tr>
          </tbody>
        </table>
      );

      const cell = screen.getByTestId('table-cell');
      expect(cell).toBeInTheDocument();
      expect(cell.tagName).toBe('TD');
      expect(cell).toHaveClass('p-4', 'align-middle');
    });

    it('has checkbox-specific styling', () => {
      render(
        <table>
          <tbody>
            <tr>
              <TableCell data-testid="checkbox-cell">
                <input type="checkbox" role="checkbox" />
              </TableCell>
            </tr>
          </tbody>
        </table>
      );

      const cell = screen.getByTestId('checkbox-cell');
      expect(cell).toHaveClass('[&:has([role=checkbox])]:pr-0');
    });

    it('has correct display name', () => {
      expect(TableCell.displayName).toBe('TableCell');
    });
  });

  describe('TableCaption', () => {
    it('renders as caption element', () => {
      render(
        <table>
          <TableCaption data-testid="table-caption">Table Caption</TableCaption>
          <tbody>
            <tr>
              <td>Cell</td>
            </tr>
          </tbody>
        </table>
      );

      const caption = screen.getByTestId('table-caption');
      expect(caption).toBeInTheDocument();
      expect(caption.tagName).toBe('CAPTION');
      expect(caption).toHaveClass('mt-4', 'text-sm', 'text-muted-foreground');
    });

    it('has correct display name', () => {
      expect(TableCaption.displayName).toBe('TableCaption');
    });
  });

  describe('Table composition', () => {
    it('renders complete table structure', () => {
      render(
        <Table>
          <TableCaption>A list of recent invoices</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Method</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell className="font-medium">INV001</TableCell>
              <TableCell>Paid</TableCell>
              <TableCell>Credit Card</TableCell>
              <TableCell className="text-right">$250.00</TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-medium">INV002</TableCell>
              <TableCell>Pending</TableCell>
              <TableCell>PayPal</TableCell>
              <TableCell className="text-right">$150.00</TableCell>
            </TableRow>
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell colSpan={3}>Total</TableCell>
              <TableCell className="text-right">$400.00</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      );

      expect(screen.getByText('A list of recent invoices')).toBeInTheDocument();
      expect(screen.getByText('Invoice')).toBeInTheDocument();
      expect(screen.getByText('Status')).toBeInTheDocument();
      expect(screen.getByText('INV001')).toBeInTheDocument();
      expect(screen.getByText('Paid')).toBeInTheDocument();
      expect(screen.getByText('Total')).toBeInTheDocument();
    });

    it('works with minimal structure', () => {
      render(
        <Table>
          <TableBody>
            <TableRow>
              <TableCell>Simple Cell</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      );

      expect(screen.getByText('Simple Cell')).toBeInTheDocument();
    });
  });

  describe('accessibility', () => {
    it('maintains semantic table structure', () => {
      render(
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Name</TableHead>
              <TableHead scope="col">Age</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>John</TableCell>
              <TableCell>30</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      );

      const table = screen.getByRole('table');
      expect(table).toBeInTheDocument();

      const columnHeaders = screen.getAllByRole('columnheader');
      expect(columnHeaders).toHaveLength(2);

      const cells = screen.getAllByRole('cell');
      expect(cells).toHaveLength(2);
    });

    it('supports aria attributes', () => {
      render(
        <Table aria-label="Data table">
          <TableCaption>Employee information</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead aria-sort="ascending">Name</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>John Doe</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      );

      const table = screen.getByLabelText('Data table');
      expect(table).toBeInTheDocument();

      const sortableHeader = screen.getByText('Name');
      expect(sortableHeader).toHaveAttribute('aria-sort', 'ascending');
    });

    it('supports table headers association', () => {
      render(
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead id="name-header">Name</TableHead>
              <TableHead id="age-header">Age</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell headers="name-header">John</TableCell>
              <TableCell headers="age-header">30</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      );

      const nameCell = screen.getByText('John');
      const ageCell = screen.getByText('30');

      expect(nameCell).toHaveAttribute('headers', 'name-header');
      expect(ageCell).toHaveAttribute('headers', 'age-header');
    });
  });

  describe('responsive behavior', () => {
    it('has overflow-auto wrapper for horizontal scrolling', () => {
      render(
        <Table data-testid="responsive-table">
          <TableBody>
            <TableRow>
              <TableCell>Cell 1</TableCell>
              <TableCell>Cell 2</TableCell>
              <TableCell>Cell 3</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      );

      const table = screen.getByTestId('responsive-table');
      const wrapper = table.parentElement;
      expect(wrapper).toHaveClass('overflow-auto');
    });
  });

  describe('styling variations', () => {
    it('supports custom styling on all components', () => {
      render(
        <Table className="border-2">
          <TableHeader className="bg-gray-100">
            <TableRow className="hover:bg-gray-200">
              <TableHead className="font-bold">Header</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="bg-white">
            <TableRow className="odd:bg-gray-50">
              <TableCell className="text-center">Cell</TableCell>
            </TableRow>
          </TableBody>
          <TableFooter className="bg-gray-200">
            <TableRow>
              <TableCell className="font-semibold">Footer</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      );

      expect(screen.getByText('Header').closest('table')).toHaveClass(
        'border-2'
      );
      expect(screen.getByText('Header').closest('thead')).toHaveClass(
        'bg-gray-100'
      );
      expect(screen.getByText('Header')).toHaveClass('font-bold');
      expect(screen.getByText('Cell').closest('tbody')).toHaveClass('bg-white');
      expect(screen.getByText('Cell')).toHaveClass('text-center');
      expect(screen.getByText('Footer').closest('tfoot')).toHaveClass(
        'bg-gray-200'
      );
    });
  });
});
