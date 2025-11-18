#!/usr/bin/env node
/**
 * Lighthouse Performance Testing
 *
 * Runs Lighthouse audits on the SkyDrop web application
 * Checks for performance, accessibility, best practices, and SEO scores
 */

import lighthouse from 'lighthouse';
import { launch } from 'chrome-launcher';

const APP_URL = process.env.LIGHTHOUSE_URL || 'http://localhost:47200';

const config = {
  extends: 'lighthouse:default',
  settings: {
    onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
    formFactor: 'desktop',
    throttling: {
      rttMs: 40,
      throughputKbps: 10240,
      cpuSlowdownMultiplier: 1,
      requestLatencyMs: 0,
      downloadThroughputKbps: 0,
      uploadThroughputKbps: 0,
    },
    screenEmulation: {
      mobile: false,
      width: 1350,
      height: 940,
      deviceScaleFactor: 1,
      disabled: false,
    },
  },
};

async function runLighthouse() {
  console.log(`\n🚀 Running Lighthouse on ${APP_URL}\n`);

  const chrome = await launch({ chromeFlags: ['--headless'] });
  const options = {
    logLevel: 'info',
    output: 'html',
    port: chrome.port,
  };

  try {
    const runnerResult = await lighthouse(APP_URL, options, config);

    // The gathered artifacts and report
    const reportHtml = runnerResult.report;
    const lhr = runnerResult.lhr;

    console.log('\n📊 Lighthouse Results:\n');
    console.log(`   Performance:      ${Math.round(lhr.categories.performance.score * 100)}/100`);
    console.log(`   Accessibility:    ${Math.round(lhr.categories.accessibility.score * 100)}/100`);
    console.log(`   Best Practices:   ${Math.round(lhr.categories['best-practices'].score * 100)}/100`);
    console.log(`   SEO:              ${Math.round(lhr.categories.seo.score * 100)}/100\n`);

    // Check if scores meet thresholds
    const thresholds = {
      performance: 80,
      accessibility: 90,
      'best-practices': 80,
      seo: 90,
    };

    let passed = true;
    for (const [category, threshold] of Object.entries(thresholds)) {
      const score = Math.round(lhr.categories[category].score * 100);
      if (score < threshold) {
        console.log(`❌ ${category} score ${score} is below threshold ${threshold}`);
        passed = false;
      }
    }

    if (passed) {
      console.log('✅ All Lighthouse checks passed!\n');
      process.exit(0);
    } else {
      console.log('❌ Some Lighthouse checks failed\n');
      process.exit(1);
    }
  } catch (error) {
    console.error('Error running Lighthouse:', error);
    process.exit(1);
  } finally {
    await chrome.kill();
  }
}

runLighthouse();
