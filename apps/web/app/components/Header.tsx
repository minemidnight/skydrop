import { hasPermission, PERMISSIONS } from '@skydrop/shared';
import {
  Avatar,
  AvatarFallback,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@skydrop/ui';
import {
  ChevronDown,
  Loader2,
  LogOut,
  MapPin,
  Shield,
  User,
} from 'lucide-react';
import { Form, Link, useLocation } from 'react-router-dom';

import { useAuth } from '~/lib/auth';
import { slugify } from '~/lib/utils';

interface HeaderProps {
  locations: Record<string, { name: string; count: number }[]>;
}

export function Header({ locations }: HeaderProps) {
  const location = useLocation();
  const { user, isLoading } = useAuth();

  const isActive = (path: string) => {
    if (path === '/' && location.pathname === '/') return true;
    if (path !== '/' && location.pathname.startsWith(path)) return true;
    return false;
  };

  const linkClass = (path: string) =>
    isActive(path)
      ? 'text-blue-600 font-medium'
      : 'text-gray-500 hover:text-gray-900';

  const renderAuthControls = () => {
    if (isLoading) {
      return <Loader2 className="h-6 w-6 animate-spin text-gray-500" />;
    }

    if (user) {
      const canModerate =
        Boolean(hasPermission(user.role, PERMISSIONS.MODERATE_REVIEWS)) ||
        Boolean(hasPermission(user.role, PERMISSIONS.MODERATE_SUBMISSIONS));

      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-8 w-8 rounded-full">
              <Avatar className="h-8 w-8">
                <AvatarFallback>
                  {user.name?.charAt(0).toUpperCase() ??
                    user.email.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56" align="end" forceMount>
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">
                  {user.name ?? user.email}
                </p>
                <p className="text-xs leading-none text-muted-foreground">
                  {user.email}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/profile">
                <User className="mr-2 h-4 w-4" />
                <span>Profile</span>
              </Link>
            </DropdownMenuItem>
            {canModerate && (
              <DropdownMenuItem asChild>
                <Link to="/admin">
                  <Shield className="mr-2 h-4 w-4" />
                  <span>Admin Dashboard</span>
                </Link>
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <Form action="/logout" method="post" className="w-full">
              <button type="submit" className="w-full text-left">
                <DropdownMenuItem>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </button>
            </Form>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    }

    return (
      <Button asChild>
        <Link to="/login">Login</Link>
      </Button>
    );
  };

  return (
    <header className="bg-white shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center py-4">
          <div className="flex items-center">
            <Link to="/" className="text-2xl font-bold text-gray-900">
              SkyDrop
            </Link>
          </div>
          <nav className="hidden md:flex items-center space-x-8">
            <Link to="/" className={linkClass('/')}>
              Explore
            </Link>

            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center text-gray-500 hover:text-gray-900">
                Locations <ChevronDown className="h-4 w-4 ml-1" />
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                {Object.entries(locations).map(([country, regions]) => (
                  <DropdownMenuSub key={country}>
                    <DropdownMenuSubTrigger>
                      <MapPin className="mr-2 h-4 w-4" />
                      <span>{country}</span>
                    </DropdownMenuSubTrigger>
                    <DropdownMenuPortal>
                      <DropdownMenuSubContent>
                        {regions.map(region => (
                          <DropdownMenuItem key={region.name} asChild>
                            <Link
                              to={`/country/${slugify(country)}/${slugify(
                                region.name
                              )}`}
                            >
                              {region.name} ({region.count})
                            </Link>
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuSubContent>
                    </DropdownMenuPortal>
                  </DropdownMenuSub>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <Link to="/for-dropzones" className={linkClass('/for-dropzones')}>
              For Dropzones
            </Link>
            <div className="flex items-center space-x-4">
              {renderAuthControls()}
            </div>
          </nav>
          <div className="md:hidden">{renderAuthControls()}</div>
        </div>
      </div>
    </header>
  );
}
