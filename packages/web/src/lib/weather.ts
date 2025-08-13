import { prisma } from '@/server/db';

export interface WeatherData {
  temperature: number;
  windSpeed: number;
  humidity: number;
  visibility: number;
  conditions: string;
  cloudCover: number;
  precipitation: number;
}

export interface SeasonalData {
  month: number;
  avgTempCelsius: number;
  avgWindSpeedKmh: number;
  rainyDaysPct: number;
  cloudCoverPct: number;
  visibility: string;
  jumpableDaysPct: number;
  jumpablePhrase: string;
}

// Fetch current weather from OpenWeatherMap API
export async function fetchCurrentWeather(
  lat: number,
  lon: number
): Promise<WeatherData | null> {
  const API_KEY = process.env.OPENWEATHER_API_KEY;

  if (!API_KEY) {
    console.warn('OpenWeatherMap API key not configured');
    return null;
  }

  try {
    const response = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`,
      { next: { revalidate: 900 } } // Cache current weather for 15 minutes
    );

    if (!response.ok) {
      throw new Error(`Weather API responded with ${response.status}`);
    }

    const data = await response.json();

    return {
      temperature: Math.round(data.main.temp),
      windSpeed: Math.round(data.wind?.speed * 3.6 || 0), // Convert m/s to km/h
      humidity: data.main.humidity,
      visibility: Math.round((data.visibility || 10000) / 1000), // Convert m to km
      conditions: data.weather[0]?.description || 'Unknown',
      cloudCover: data.clouds?.all || 0,
      precipitation: data.rain?.['1h'] || data.snow?.['1h'] || 0,
    };
  } catch (error) {
    console.error('Failed to fetch current weather:', error);
    return null;
  }
}

// Fetch seasonal weather data (using climatology API or historical data)
export async function fetchSeasonalWeather(
  lat: number,
  lon: number
): Promise<SeasonalData[]> {
  // Using lat for weather calculations, lon parameter reserved for future use
  console.log('[Weather] Fetching for coordinates:', lat, lon);
  // For demo purposes, using simplified seasonal patterns
  // In production, you'd use a climatology API like WorldClim or historical weather data

  const baseTemp = getBaseTemperature(lat);
  const seasonalData: SeasonalData[] = [];

  for (let month = 1; month <= 12; month++) {
    const seasonalTemp = getSeasonalTemperature(baseTemp, month, lat);
    const windSpeed = getSeasonalWindSpeed(month, lat);
    const rainyDays = getRainyDaysPercent(month, lat);
    const cloudCover = getCloudCoverPercent(month, lat);
    const jumpableDays = calculateJumpableDays(
      seasonalTemp,
      windSpeed,
      rainyDays
    );

    seasonalData.push({
      month,
      avgTempCelsius: Math.round(seasonalTemp * 10) / 10,
      avgWindSpeedKmh: Math.round(windSpeed),
      rainyDaysPct: Math.round(rainyDays),
      cloudCoverPct: Math.round(cloudCover),
      visibility: getVisibilityCategory(cloudCover, rainyDays),
      jumpableDaysPct: Math.round(jumpableDays),
      jumpablePhrase: getJumpablePhrase(jumpableDays, windSpeed, rainyDays),
    });
  }

  return seasonalData;
}

// Helper functions for seasonal weather estimation
function getBaseTemperature(lat: number): number {
  // Simplified temperature model based on latitude
  const absLat = Math.abs(lat);
  if (absLat < 23.5) return 28; // Tropical
  if (absLat < 40) return 20; // Subtropical
  if (absLat < 60) return 12; // Temperate
  return 2; // Polar
}

function getSeasonalTemperature(
  baseTemp: number,
  month: number,
  lat: number
): number {
  // Northern hemisphere seasonal variation
  const isNorthern = lat > 0;
  const seasonalFactor = isNorthern
    ? Math.cos(((month - 7) * Math.PI) / 6) // Peak in July for Northern
    : Math.cos(((month - 1) * Math.PI) / 6); // Peak in January for Southern

  const variation = Math.abs(lat) > 40 ? 15 : 8; // Higher latitudes have more variation
  return baseTemp + seasonalFactor * variation;
}

function getSeasonalWindSpeed(month: number, lat: number): number {
  // Simplified wind speed model (generally higher in winter)
  const baseWind = 15;
  const seasonalFactor =
    Math.abs(lat) > 40 ? Math.sin(((month - 1) * Math.PI) / 6) * 5 : 3;
  return Math.max(5, baseWind + seasonalFactor);
}

function getRainyDaysPercent(month: number, lat: number): number {
  // Simplified precipitation model
  const absLat = Math.abs(lat);
  if (absLat < 23.5) {
    // Tropical: wet and dry seasons
    return lat > 0
      ? month >= 5 && month <= 10
        ? 60
        : 20 // Northern tropical
      : month >= 11 || month <= 4
        ? 60
        : 20; // Southern tropical
  }

  // Temperate: more rain in winter/spring
  const basePrecip = 30;
  const seasonalFactor = Math.sin(((month - 1) * Math.PI) / 6) * 15;
  return Math.max(10, Math.min(70, basePrecip + seasonalFactor));
}

function getCloudCoverPercent(month: number, lat: number): number {
  // Generally more clouds in winter and rainy seasons
  const rainyDays = getRainyDaysPercent(month, lat);
  return Math.min(90, rainyDays + 20);
}

function calculateJumpableDays(
  temp: number,
  wind: number,
  rainyDays: number
): number {
  let jumpableDays = 80; // Base jumpable days percentage

  // Temperature penalties
  if (temp < 5) jumpableDays -= 30;
  else if (temp < 10) jumpableDays -= 15;
  else if (temp > 35) jumpableDays -= 10;

  // Wind penalties
  if (wind > 25) jumpableDays -= 25;
  else if (wind > 20) jumpableDays -= 15;
  else if (wind > 15) jumpableDays -= 5;

  // Rain penalties
  jumpableDays -= rainyDays * 0.8;

  return Math.max(10, Math.min(95, jumpableDays));
}

function getVisibilityCategory(cloudCover: number, rainyDays: number): string {
  if (cloudCover < 30 && rainyDays < 20) return 'Excellent';
  if (cloudCover < 60 && rainyDays < 40) return 'Good';
  if (cloudCover < 80 && rainyDays < 60) return 'Fair';
  return 'Poor';
}

function getJumpablePhrase(
  jumpableDays: number,
  windSpeed: number,
  rainyDays: number
): string {
  if (jumpableDays > 85) return 'Excellent conditions year-round';
  if (jumpableDays > 70) return 'Great for skydiving';
  if (jumpableDays > 55) return 'Good with weather variations';
  if (jumpableDays > 40) return 'Seasonal limitations';
  if (windSpeed > 25) return 'Often windy - check conditions';
  if (rainyDays > 60) return 'Frequently rainy season';
  return 'Challenging weather conditions';
}

// Update weather data for a dropzone
export async function updateDropzoneWeather(
  dropzoneId: string,
  lat: number,
  lon: number
): Promise<void> {
  try {
    // Get seasonal data
    const seasonalData = await fetchSeasonalWeather(lat, lon);

    // Update database with seasonal data
    for (const data of seasonalData) {
      await prisma.weatherData.upsert({
        where: {
          dropzoneId_month: {
            dropzoneId,
            month: data.month,
          },
        },
        create: {
          dropzoneId,
          month: data.month,
          avgTempCelsius: data.avgTempCelsius,
          avgWindSpeedKmh: data.avgWindSpeedKmh,
          rainyDaysPct: data.rainyDaysPct,
          cloudCoverPct: data.cloudCoverPct,
          visibility: data.visibility,
          jumpablePhrase: data.jumpablePhrase,
          jumpableDaysPct: data.jumpableDaysPct,
        },
        update: {
          avgTempCelsius: data.avgTempCelsius,
          avgWindSpeedKmh: data.avgWindSpeedKmh,
          rainyDaysPct: data.rainyDaysPct,
          cloudCoverPct: data.cloudCoverPct,
          visibility: data.visibility,
          jumpablePhrase: data.jumpablePhrase,
          jumpableDaysPct: data.jumpableDaysPct,
          updatedAt: new Date(),
        },
      });
    }
  } catch (error) {
    console.error(
      `Failed to update weather data for dropzone ${dropzoneId}:`,
      error
    );
    throw error;
  }
}

// Get best months for a dropzone
export async function getBestMonths(dropzoneId: string): Promise<string[]> {
  const weatherData = await prisma.weatherData.findMany({
    where: { dropzoneId },
    orderBy: { jumpableDaysPct: 'desc' },
    take: 4,
  });

  return weatherData.map(w =>
    new Date(2000, w.month - 1).toLocaleDateString('en', { month: 'short' })
  );
}

// Get current season info
export function getCurrentSeasonInfo(
  weatherData: SeasonalData[],
  lat: number
): {
  currentMonth: number;
  season: string;
  monthData: SeasonalData | null;
} {
  const currentMonth = new Date().getMonth() + 1;
  const monthData = weatherData.find(w => w.month === currentMonth);

  // Determine season based on latitude and month
  const isNorthern = lat > 0;
  let season: string;

  if (isNorthern) {
    if ([12, 1, 2].includes(currentMonth)) season = 'Winter';
    else if ([3, 4, 5].includes(currentMonth)) season = 'Spring';
    else if ([6, 7, 8].includes(currentMonth)) season = 'Summer';
    else season = 'Fall';
  } else {
    // Southern hemisphere seasons are opposite
    if ([6, 7, 8].includes(currentMonth)) season = 'Winter';
    else if ([9, 10, 11].includes(currentMonth)) season = 'Spring';
    else if ([12, 1, 2].includes(currentMonth)) season = 'Summer';
    else season = 'Fall';
  }

  return { currentMonth, season, monthData: monthData || null };
}
