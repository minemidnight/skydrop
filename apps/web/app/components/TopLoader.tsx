import { useNavigation } from 'react-router-dom';

import { cn } from '~/lib/utils';

export function TopLoader() {
  const navigation = useNavigation();
  const isLoading = navigation.state === 'loading';

  return (
    <div
      className={cn(
        'fixed top-0 left-0 right-0 h-1 z-50',
        // Hide the loader when not loading, but keep it in the DOM
        // to avoid layout shifts if you add other fixed elements.
        isLoading ? 'opacity-100' : 'opacity-0',
        'transition-opacity duration-300 ease-in-out'
      )}
    >
      <div className="h-full bg-gradient-to-r from-blue-500 via-sky-500 to-cyan-500 animate-pulse" />
    </div>
  );
}
