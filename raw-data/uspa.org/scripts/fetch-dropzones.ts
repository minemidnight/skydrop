#!/usr/bin/env tsx

import fs from 'fs';
import path from 'path';

// Types
interface USPAQuery {
  PageIndex: number;
  PageSize: number;
  SortField: string | null;
  SortAsc: boolean;
  Search: string | null;
  Filters: any[];
  RangeFilters: any[];
  RawFilters: string;
  ViewRangeStart: string | null;
  ViewRangeEnd: string | null;
}

interface USPAField {
  Name: string;
  Value: any;
  DefaultFormatSpecifier: string | null;
  FormattedValue: string;
  Title: string;
  TooltipEnabled: boolean;
  TooltipTitle: string | null;
  TooltipContent: string | null;
  OverrideValueForInlineEdit: string | null;
  TooltipHeight: number;
  TooltipWidth: number;
  IsEnabled: boolean;
}

interface USPADropzone {
  id: string;
  userId: number;
  datePublished: string;
  fields: USPAField[];
  buttons: any[];
  buttonGroups: any[];
  tooltipTitle: string;
  tooltipContent: string;
  tooltipHeight: number;
  tooltipWidth: number;
  overrideValueForInlineEdit: number;
  customData: {
    encdata: string;
  };
  viewUrl: string;
  viewUrlPopup: string;
  editUrl: string;
  editUrlPopup: string;
}

interface USPAResponse {
  query: USPAQuery;
  totalResults: number;
  totalPages: number;
  firstResult: number;
  results: USPADropzone[];
  gridButtons: any[];
  gridButtonGroups: any[];
}

interface CollectedData {
  metadata: {
    fetchedAt: string;
    totalResults: number;
    totalPages: number;
    actualResults: number;
    source: string;
  };
  dropzones: USPADropzone[];
}

// Configuration
const BASE_URL =
  'https://www.uspa.org/DesktopModules/DnnSharp/ActionGrid/Api.ashx';
const OUTPUT_DIR = path.join(__dirname, '..', 'dzlocator', 'aug-13-2025');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'all-dropzones.json');

// Headers from the working curl command
const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (X11; Linux x86_64; rv:139.0) Gecko/20100101 Firefox/139.0',
  Accept: 'application/json, text/plain, */*',
  'Accept-Language': 'en-US,en;q=0.5',
  'Accept-Encoding': 'gzip, deflate, br, zstd',
  'Content-Type':
    'multipart/form-data; boundary=----geckoformboundaryf4dcad1116445c6077ec94ee37aa8bfa',
  Origin: 'https://www.uspa.org',
  'Sec-GPC': '1',
  Connection: 'keep-alive',
  Referer: 'https://www.uspa.org/dzlocator?pagesize=16',
  Cookie:
    'dnn_IsMobile=False; language=en-US; .ASPXANONYMOUS=2LbBSGA7Uvckr6OWA9-zfDxMzMqs9d7iOct0SzhYUoltK0Bzk7q1B8mQGuJjN_xD6Cu8hFdhL8e3FNeMqxVbT7ISoacNu6o1Bhg_zV8nUO2iqUJT0; __RequestVerificationToken=hC4L34cDw796GLWy5D2PKbfEOUmRP43SD4_t0EcqEYStSrdn7UMuR-IeDf5aPGs8nHwrng2; _ga_PQ9XWFVSYW=GS2.1.s1755054828$o1$g0$t1755054828$j60$l0$h0; _ga=GA1.1.1406017004.1755054829',
  'Sec-Fetch-Dest': 'empty',
  'Sec-Fetch-Mode': 'cors',
  'Sec-Fetch-Site': 'same-origin',
  TE: 'trailers',
};

// Query parameters
const QUERY_PARAMS = new URLSearchParams({
  method: 'GetData',
  language: 'en-US',
  TabId: '520',
  _aliasid: '12',
  _mid: '2653',
  _tabid: '520',
  _url: 'https://www.uspa.org/dzlocator',
  referrer: 'https://www.google.com/',
  timezone: '-180',
  view: 'Cards',
  pagesize: '16',
});

const BOUNDARY = '----geckoformboundaryf4dcad1116445c6077ec94ee37aa8bfa';

function createFormData(pageIndex: number): string {
  const query: USPAQuery = {
    PageIndex: pageIndex,
    PageSize: 16,
    SortField: null,
    SortAsc: true,
    Search: null,
    Filters: [],
    RangeFilters: [],
    RawFilters: '',
    ViewRangeStart: null,
    ViewRangeEnd: null,
  };

  return `--${BOUNDARY}\r\nContent-Disposition: form-data; name="query"\r\n\r\n${JSON.stringify(query)}\r\n--${BOUNDARY}--\r\n`;
}

async function fetchPage(pageIndex: number): Promise<USPAResponse | null> {
  const url = `${BASE_URL}?${QUERY_PARAMS.toString()}`;
  const formData = createFormData(pageIndex);

  console.log(`Fetching page ${pageIndex}...`);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: HEADERS,
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data: USPAResponse = await response.json();
    console.log(`Page ${pageIndex}: ${data.results?.length ?? 0} results`);

    return data;
  } catch (error) {
    console.error(`Error fetching page ${pageIndex}:`, error);
    return null;
  }
}

async function fetchAllPages(): Promise<void> {
  console.log('Starting USPA dropzone data collection...');

  // Ensure output directory exists
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  const allResults: USPADropzone[] = [];
  let totalResults = 0;
  let totalPages = 0;
  let pageIndex = 1;

  // Fetch first page to get total count
  const firstPage = await fetchPage(pageIndex);
  if (!firstPage) {
    console.error('Failed to fetch first page');
    return;
  }

  totalResults = firstPage.totalResults;
  totalPages = firstPage.totalPages;

  console.log(`Total results: ${totalResults}, Total pages: ${totalPages}`);

  // Add first page results
  if (firstPage.results) {
    allResults.push(...firstPage.results);
  }

  // Fetch remaining pages
  for (pageIndex = 2; pageIndex <= totalPages; pageIndex++) {
    const pageData = await fetchPage(pageIndex);

    if (pageData && pageData.results) {
      allResults.push(...pageData.results);
    }

    // Add delay to be respectful to the server
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  // Create final data structure
  const finalData: CollectedData = {
    metadata: {
      fetchedAt: new Date().toISOString(),
      totalResults: totalResults,
      totalPages: totalPages,
      actualResults: allResults.length,
      source: 'https://www.uspa.org/dzlocator',
    },
    dropzones: allResults,
  };

  // Write to file
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(finalData, null, 2));

  console.log(`\nData collection complete!`);
  console.log(`Total dropzones collected: ${allResults.length}`);
  console.log(`Output file: ${OUTPUT_FILE}`);
}

// Run the script
if (require.main === module) {
  fetchAllPages().catch(console.error);
}

export { fetchAllPages, type USPADropzone, type CollectedData };
