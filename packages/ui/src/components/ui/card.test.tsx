import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from './card';

describe('Card Components', () => {
  describe('Card', () => {
    it('renders with default props', () => {
      render(<Card data-testid="card">Card Content</Card>);

      const card = screen.getByTestId('card');
      expect(card).toBeInTheDocument();
      expect(card).toHaveClass(
        'rounded-lg',
        'border',
        'bg-card',
        'text-card-foreground',
        'shadow-sm'
      );
    });

    it('applies custom className', () => {
      render(
        <Card className="custom-class" data-testid="card">
          Card
        </Card>
      );

      const card = screen.getByTestId('card');
      expect(card).toHaveClass('custom-class');
    });

    it('forwards ref correctly', () => {
      let cardRef: HTMLDivElement | null = null;

      render(
        <Card
          ref={ref => {
            cardRef = ref;
          }}
        >
          Card
        </Card>
      );

      expect(cardRef).toBeInstanceOf(HTMLDivElement);
    });

    it('passes through HTML div attributes', () => {
      render(
        <Card id="test-card" data-testid="custom-card" aria-label="Custom card">
          Card Content
        </Card>
      );

      const card = screen.getByTestId('custom-card');
      expect(card).toHaveAttribute('id', 'test-card');
      expect(card).toHaveAttribute('aria-label', 'Custom card');
    });

    it('has correct display name', () => {
      expect(Card.displayName).toBe('Card');
    });
  });

  describe('CardHeader', () => {
    it('renders with default props', () => {
      render(<CardHeader data-testid="card-header">Header Content</CardHeader>);

      const header = screen.getByTestId('card-header');
      expect(header).toBeInTheDocument();
      expect(header).toHaveClass('flex', 'flex-col', 'space-y-1.5', 'p-6');
    });

    it('applies custom className', () => {
      render(
        <CardHeader className="custom-header" data-testid="header">
          Header
        </CardHeader>
      );

      const header = screen.getByTestId('header');
      expect(header).toHaveClass('custom-header');
    });

    it('forwards ref correctly', () => {
      let headerRef: HTMLDivElement | null = null;

      render(
        <CardHeader
          ref={ref => {
            headerRef = ref;
          }}
        >
          Header
        </CardHeader>
      );

      expect(headerRef).toBeInstanceOf(HTMLDivElement);
    });

    it('has correct display name', () => {
      expect(CardHeader.displayName).toBe('CardHeader');
    });
  });

  describe('CardTitle', () => {
    it('renders as h3 element with default props', () => {
      render(<CardTitle>Card Title</CardTitle>);

      const title = screen.getByRole('heading', { level: 3 });
      expect(title).toBeInTheDocument();
      expect(title).toHaveTextContent('Card Title');
      expect(title).toHaveClass(
        'text-2xl',
        'font-semibold',
        'leading-none',
        'tracking-tight'
      );
    });

    it('applies custom className', () => {
      render(<CardTitle className="custom-title">Title</CardTitle>);

      const title = screen.getByRole('heading');
      expect(title).toHaveClass('custom-title');
    });

    it('forwards ref correctly', () => {
      let titleRef: HTMLHeadingElement | null = null;

      render(
        <CardTitle
          ref={ref => {
            titleRef = ref;
          }}
        >
          Title
        </CardTitle>
      );

      expect(titleRef).toBeInstanceOf(HTMLHeadingElement);
    });

    it('passes through HTML heading attributes', () => {
      render(
        <CardTitle id="test-title" data-testid="custom-title">
          Title Content
        </CardTitle>
      );

      const title = screen.getByTestId('custom-title');
      expect(title).toHaveAttribute('id', 'test-title');
    });

    it('has correct display name', () => {
      expect(CardTitle.displayName).toBe('CardTitle');
    });
  });

  describe('CardDescription', () => {
    it('renders as p element with default props', () => {
      render(<CardDescription>Card Description</CardDescription>);

      const description = screen.getByText('Card Description');
      expect(description).toBeInTheDocument();
      expect(description.tagName).toBe('P');
      expect(description).toHaveClass('text-sm', 'text-muted-foreground');
    });

    it('applies custom className', () => {
      render(
        <CardDescription className="custom-desc">Description</CardDescription>
      );

      const description = screen.getByText('Description');
      expect(description).toHaveClass('custom-desc');
    });

    it('forwards ref correctly', () => {
      let descRef: HTMLParagraphElement | null = null;

      render(
        <CardDescription
          ref={ref => {
            descRef = ref;
          }}
        >
          Description
        </CardDescription>
      );

      expect(descRef).toBeInstanceOf(HTMLParagraphElement);
    });

    it('has correct display name', () => {
      expect(CardDescription.displayName).toBe('CardDescription');
    });
  });

  describe('CardContent', () => {
    it('renders with default props', () => {
      render(<CardContent data-testid="card-content">Content</CardContent>);

      const content = screen.getByTestId('card-content');
      expect(content).toBeInTheDocument();
      expect(content).toHaveClass('p-6', 'pt-0');
    });

    it('applies custom className', () => {
      render(
        <CardContent className="custom-content" data-testid="content">
          Content
        </CardContent>
      );

      const content = screen.getByTestId('content');
      expect(content).toHaveClass('custom-content');
    });

    it('forwards ref correctly', () => {
      let contentRef: HTMLDivElement | null = null;

      render(
        <CardContent
          ref={ref => {
            contentRef = ref;
          }}
        >
          Content
        </CardContent>
      );

      expect(contentRef).toBeInstanceOf(HTMLDivElement);
    });

    it('has correct display name', () => {
      expect(CardContent.displayName).toBe('CardContent');
    });
  });

  describe('CardFooter', () => {
    it('renders with default props', () => {
      render(<CardFooter data-testid="card-footer">Footer</CardFooter>);

      const footer = screen.getByTestId('card-footer');
      expect(footer).toBeInTheDocument();
      expect(footer).toHaveClass('flex', 'items-center', 'p-6', 'pt-0');
    });

    it('applies custom className', () => {
      render(
        <CardFooter className="custom-footer" data-testid="footer">
          Footer
        </CardFooter>
      );

      const footer = screen.getByTestId('footer');
      expect(footer).toHaveClass('custom-footer');
    });

    it('forwards ref correctly', () => {
      let footerRef: HTMLDivElement | null = null;

      render(
        <CardFooter
          ref={ref => {
            footerRef = ref;
          }}
        >
          Footer
        </CardFooter>
      );

      expect(footerRef).toBeInstanceOf(HTMLDivElement);
    });

    it('has correct display name', () => {
      expect(CardFooter.displayName).toBe('CardFooter');
    });
  });

  describe('Card composition', () => {
    it('renders complete card structure', () => {
      render(
        <Card data-testid="complete-card">
          <CardHeader>
            <CardTitle>Test Card</CardTitle>
            <CardDescription>This is a test card description</CardDescription>
          </CardHeader>
          <CardContent>
            <p>This is the card content</p>
          </CardContent>
          <CardFooter>
            <button>Action</button>
          </CardFooter>
        </Card>
      );

      const card = screen.getByTestId('complete-card');
      expect(card).toBeInTheDocument();

      expect(
        screen.getByRole('heading', { name: 'Test Card' })
      ).toBeInTheDocument();
      expect(
        screen.getByText('This is a test card description')
      ).toBeInTheDocument();
      expect(screen.getByText('This is the card content')).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Action' })
      ).toBeInTheDocument();
    });

    it('works with minimal structure', () => {
      render(
        <Card>
          <CardContent>Simple card content</CardContent>
        </Card>
      );

      expect(screen.getByText('Simple card content')).toBeInTheDocument();
    });

    it('supports nested content', () => {
      render(
        <Card>
          <CardHeader>
            <CardTitle>
              <span>Complex</span> Title
            </CardTitle>
            <CardDescription>
              Description with <strong>emphasis</strong>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div>
              <p>Paragraph 1</p>
              <p>Paragraph 2</p>
            </div>
          </CardContent>
        </Card>
      );

      expect(screen.getByText('Complex')).toBeInTheDocument();
      expect(screen.getByText('Title')).toBeInTheDocument();
      expect(screen.getByText('emphasis')).toBeInTheDocument();
      expect(screen.getByText('Paragraph 1')).toBeInTheDocument();
      expect(screen.getByText('Paragraph 2')).toBeInTheDocument();
    });
  });

  describe('accessibility', () => {
    it('supports aria attributes on all components', () => {
      render(
        <Card aria-label="Test card">
          <CardHeader aria-label="Card header">
            <CardTitle aria-level={2}>Title</CardTitle>
            <CardDescription aria-describedby="desc-help">
              Description
            </CardDescription>
          </CardHeader>
          <CardContent aria-label="Card content">Content</CardContent>
          <CardFooter aria-label="Card footer">Footer</CardFooter>
        </Card>
      );

      expect(screen.getByLabelText('Test card')).toBeInTheDocument();
      expect(screen.getByLabelText('Card header')).toBeInTheDocument();
      expect(screen.getByLabelText('Card content')).toBeInTheDocument();
      expect(screen.getByLabelText('Card footer')).toBeInTheDocument();
    });

    it('maintains semantic structure', () => {
      render(
        <Card>
          <CardHeader>
            <CardTitle>Semantic Title</CardTitle>
          </CardHeader>
        </Card>
      );

      const title = screen.getByRole('heading');
      expect(title).toHaveTextContent('Semantic Title');
      expect(title.tagName).toBe('H3');
    });
  });

  describe('styling variations', () => {
    it('supports custom styling on all components', () => {
      render(
        <Card className="border-red-500">
          <CardHeader className="bg-blue-100">
            <CardTitle className="text-red-600">Styled Title</CardTitle>
            <CardDescription className="text-gray-600">
              Styled Description
            </CardDescription>
          </CardHeader>
          <CardContent className="bg-green-100">Styled Content</CardContent>
          <CardFooter className="bg-yellow-100">Styled Footer</CardFooter>
        </Card>
      );

      expect(
        screen.getByText('Styled Title').closest('[class*="border-red-500"]')
      ).toBeInTheDocument();
      expect(
        screen.getByText('Styled Title').closest('[class*="bg-blue-100"]')
      ).toBeInTheDocument();
      expect(screen.getByText('Styled Title')).toHaveClass('text-red-600');
      expect(screen.getByText('Styled Description')).toHaveClass(
        'text-gray-600'
      );
      expect(screen.getByText('Styled Content')).toHaveClass('bg-green-100');
      expect(screen.getByText('Styled Footer')).toHaveClass('bg-yellow-100');
    });
  });
});
