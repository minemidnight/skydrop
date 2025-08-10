interface WeatherBadgeProps {
  jumpableDaysPct?: number;
  currentTemp?: number;
  conditions?: string;
  windSpeed?: number;
  bestMonths?: string[];
  size?: 'sm' | 'md' | 'lg';
}

export default function WeatherBadge({
  jumpableDaysPct,
  currentTemp,
  conditions,
  windSpeed,
  bestMonths,
  size = 'sm',
}: WeatherBadgeProps) {
  if (!jumpableDaysPct && !currentTemp) return null;

  // Determine weather quality color
  const getWeatherColor = (percentage: number) => {
    if (percentage >= 80)
      return 'text-green-600 bg-green-100 dark:text-green-400 dark:bg-green-900/20';
    if (percentage >= 60)
      return 'text-yellow-600 bg-yellow-100 dark:text-yellow-400 dark:bg-yellow-900/20';
    if (percentage >= 40)
      return 'text-orange-600 bg-orange-100 dark:text-orange-400 dark:bg-orange-900/20';
    return 'text-red-600 bg-red-100 dark:text-red-400 dark:bg-red-900/20';
  };

  // Determine wind condition color
  const getWindColor = (wind: number) => {
    if (wind <= 15)
      return 'text-green-600 bg-green-100 dark:text-green-400 dark:bg-green-900/20';
    if (wind <= 25)
      return 'text-yellow-600 bg-yellow-100 dark:text-yellow-400 dark:bg-yellow-900/20';
    return 'text-red-600 bg-red-100 dark:text-red-400 dark:bg-red-900/20';
  };

  const sizeClasses = {
    sm: 'text-xs px-2 py-1',
    md: 'text-sm px-3 py-1.5',
    lg: 'text-base px-4 py-2',
  };

  return (
    <div className="flex flex-wrap gap-1">
      {/* Jumpable days percentage */}
      {jumpableDaysPct !== undefined && (
        <span
          className={`inline-flex items-center rounded-full font-medium ${sizeClasses[size]} ${getWeatherColor(jumpableDaysPct)}`}
        >
          <span className="mr-1">☀️</span>
          {Math.round(jumpableDaysPct)}% jumpable
        </span>
      )}

      {/* Current temperature */}
      {currentTemp !== undefined && (
        <span
          className={`inline-flex items-center rounded-full font-medium ${sizeClasses[size]} text-blue-600 bg-blue-100 dark:text-blue-400 dark:bg-blue-900/20`}
        >
          <span className="mr-1">🌡️</span>
          {currentTemp}°C
        </span>
      )}

      {/* Wind speed */}
      {windSpeed !== undefined && (
        <span
          className={`inline-flex items-center rounded-full font-medium ${sizeClasses[size]} ${getWindColor(windSpeed)}`}
        >
          <span className="mr-1">💨</span>
          {Math.round(windSpeed)} km/h
        </span>
      )}

      {/* Current conditions */}
      {conditions && (
        <span
          className={`inline-flex items-center rounded-full font-medium ${sizeClasses[size]} text-gray-600 bg-gray-100 dark:text-gray-400 dark:bg-gray-800`}
        >
          <span className="mr-1">🌤️</span>
          {conditions}
        </span>
      )}

      {/* Best months */}
      {bestMonths && bestMonths.length > 0 && (
        <span
          className={`inline-flex items-center rounded-full font-medium ${sizeClasses[size]} text-purple-600 bg-purple-100 dark:text-purple-400 dark:bg-purple-900/20`}
        >
          <span className="mr-1">📅</span>
          Best: {bestMonths.slice(0, 2).join(', ')}
        </span>
      )}
    </div>
  );
}
