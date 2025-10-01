import type { WeatherData } from '@skydrop/db';
import type { Season, WeatherMonthly, WeatherSeasonSummary } from '@skydrop/types';

const SEASON_MONTHS: Record<Season, number[]> = {
  spring: [3, 4, 5],
  summer: [6, 7, 8],
  fall: [9, 10, 11],
  winter: [12, 1, 2],
};

const MONTH_TO_SEASON = Object.entries(SEASON_MONTHS).reduce(
  (acc, [season, months]) => {
    months.forEach(month => {
      acc[month] = season as Season;
    });
    return acc;
  },
  {} as Record<number, Season>
);

export function normalizeMonthlyWeather(records: WeatherData[]): WeatherMonthly[] {
  return records
    .map(record => ({
      month: record.month,
      season: MONTH_TO_SEASON[record.month] ?? 'summer',
      avgTempCelsius: record.avgTempCelsius,
      avgWindSpeedKmh: record.avgWindSpeedKmh,
      rainyDaysPct: record.rainyDaysPct,
      jumpableDaysPct: record.jumpableDaysPct,
      cloudCoverPct: record.cloudCoverPct ?? null,
      lastUpdated: record.lastUpdated.toISOString(),
    }))
    .sort((a, b) => a.month - b.month);
}

export function buildSeasonSummaries(
  monthly: WeatherMonthly[]
): WeatherSeasonSummary[] {
  return (Object.entries(SEASON_MONTHS) as [Season, number[]][]).map(
    ([season, months]) => {
      const entries = monthly.filter(entry => months.includes(entry.month));

      if (entries.length === 0) {
        return {
          season,
          averageJumpableDaysPct: null,
          bestMonth: null,
          bestJumpableDaysPct: null,
        } satisfies WeatherSeasonSummary;
      }

      const averageJumpableDaysPct = Number(
        (
          entries.reduce((total, entry) => total + entry.jumpableDaysPct, 0) /
          entries.length
        ).toFixed(2)
      );

      const bestEntry = entries.reduce((best, current) =>
        current.jumpableDaysPct > best.jumpableDaysPct ? current : best
      );

      return {
        season,
        averageJumpableDaysPct,
        bestMonth: bestEntry.month,
        bestJumpableDaysPct: bestEntry.jumpableDaysPct,
      } satisfies WeatherSeasonSummary;
    }
  );
}
