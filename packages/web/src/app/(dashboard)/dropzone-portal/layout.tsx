import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';
import { prisma } from '@/server/db';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  Building2,
  BarChart3,
  Image,
  Settings,
  CreditCard,
  Calendar,
  Users,
  Mail,
} from 'lucide-react';

const navItems = [
  { href: '/dropzone-portal', icon: Building2, label: 'Overview' },
  { href: '/dropzone-portal/listing', icon: Settings, label: 'Listing' },
  { href: '/dropzone-portal/analytics', icon: BarChart3, label: 'Analytics' },
  { href: '/dropzone-portal/photos', icon: Image, label: 'Photos' },
  { href: '/dropzone-portal/events', icon: Calendar, label: 'Events' },
  { href: '/dropzone-portal/leads', icon: Users, label: 'Leads' },
  {
    href: '/dropzone-portal/subscription',
    icon: CreditCard,
    label: 'Subscription',
  },
];

export default async function DropzonePortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/api/auth/login?returnTo=/dropzone-portal');
  }

  // Check if user has a dropzone listing
  const dropzoneListing = await prisma.dropzoneListing.findFirst({
    where: { ownerId: user.id },
    include: { dropzone: true },
  });

  if (!dropzoneListing) {
    redirect('/submit?type=claim');
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-semibold text-gray-900">
                {dropzoneListing.dropzone.name} Portal
              </h1>
            </div>
            <div className="flex items-center gap-4">
              <Button variant="outline" size="sm" asChild>
                <a
                  href={`/dropzone/${dropzoneListing.dropzoneId}`}
                  target="_blank"
                >
                  View Public Page
                </a>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <a href="/profile">
                  <Mail className="h-4 w-4" />
                </a>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <nav className="w-64 bg-white border-r min-h-[calc(100vh-4rem)]">
          <div className="p-4">
            <ul className="space-y-1">
              {navItems.map(item => {
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md hover:bg-gray-100 text-gray-700 hover:text-gray-900"
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>

        {/* Main content */}
        <main className="flex-1 p-8">{children}</main>
      </div>
    </div>
  );
}
