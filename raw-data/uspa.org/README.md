# USPA Dropzone Data

This directory contains tools and data for scraping and processing dropzone information from the
United States Parachute Association (USPA) website.

## Overview

The USPA maintains a comprehensive directory of dropzones worldwide at
https://www.uspa.org/dzlocator. This data serves as the foundation for SkyDrop's dropzone database.

## Data Collection

### Current Data

- **Source**: USPA Dropzone Locator API
- **Last Updated**: August 13, 2025
- **Total Dropzones**: 336
- **Countries**: 8 (US, Canada, UAE, France, Germany, Colombia, Spain, Morocco)

### Data Quality

- ✅ 100% have coordinates, email, and phone
- ✅ 94% have websites
- ✅ All data includes airport information

## Scripts

All scripts are written in TypeScript and located in `scripts/`:

### Main Commands

```bash
# Run from raw-data/uspa.org/scripts/
tsx index.ts <command>
```

**Available Commands:**

- `fetch` - Fetch raw data from USPA API (21 pages, ~336 dropzones)
- `process` - Process raw data into clean format
- `analyze` - Analyze processed data and show statistics
- `seed` - Generate Prisma seed file for the web app
- `all` - Run complete pipeline (fetch + process + analyze + seed)

### Individual Scripts

- **`fetch-dropzones.ts`** - Scrapes all pages from USPA API
- **`process-dropzones.ts`** - Cleans and normalizes the raw data
- **`analyze-dropzones.ts`** - Provides statistics and data quality reports
- **`seed-generator.ts`** - Converts processed data to Prisma seed format

## Data Files

### Raw Data (`dzlocator/aug-13-2025/`)

- `all-dropzones.json` - Complete raw API responses (336 dropzones)
- `processed-dropzones.json` - Cleaned and structured data
- `dzlist.json` - Sample API response (legacy)
- `getitems.json` - Sample API response (legacy)

## Integration with SkyDrop

The processed USPA data is automatically converted to Prisma seed format and used as the primary
data source for the SkyDrop application.

### Seeding the Database

```bash
# From packages/web/
pnpm seed
```

This will:

1. Clear existing dropzones
2. Insert all 336 USPA dropzones in batches
3. Show statistics about the seeded data

## Data Schema Mapping

USPA fields are mapped to SkyDrop's Prisma schema:

| USPA Field         | SkyDrop Field      | Notes                                      |
| ------------------ | ------------------ | ------------------------------------------ |
| AccountName        | name               | Dropzone name                              |
| PhysicalCountry    | country            | Country name                               |
| PhysicalState      | region             | State/province                             |
| PhysicalCity       | city               | City name                                  |
| Latitude/Longitude | latitude/longitude | Coordinates (converted from DMS if needed) |
| Website            | website            | Cleaned and validated URLs                 |
| Email              | email              | Contact email                              |
| PhoneDZ            | phone              | Phone number (cleaned)                     |
| AirportName        | description        | Used in description field                  |

### Default Values

- `currency` - Mapped by country (USD, EUR, CAD, etc.)
- `isYearRound` - Default: true
- `hasAff` - Default: true (USPA dropzones typically offer AFF)
- `indoorTunnel` - Default: false

## Future Enhancements

1. **Automated Updates** - Schedule regular scraping to keep data current
2. **Enhanced Data** - Scrape individual dropzone detail pages for more information
3. **Data Validation** - Cross-reference with other sources
4. **Historical Tracking** - Track changes over time

## Usage Notes

- The USPA API uses pagination (16 results per page)
- Rate limiting: 1 second delay between requests
- Data includes international dropzones, not just US
- Some dropzones may have incomplete coordinate data (handled gracefully)

## Contributing

When updating the data collection:

1. Test scripts individually before running `all`
2. Verify data quality with the `analyze` command
3. Check the generated seed file before deploying
4. Update this README with any schema changes
