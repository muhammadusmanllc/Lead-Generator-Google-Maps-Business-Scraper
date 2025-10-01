import puppeteer, { Browser } from "puppeteer-core";
import chromium from "@sparticuz/chromium";
import axios from "axios";
import * as cheerio from "cheerio";

export interface AnalysisResult {
  category: "generic_poor" | "needs_optimization" | "good_quality";
  email?: string;
  analysisDetails: {
    hasGenericTemplate?: boolean;
    isMobileResponsive?: boolean;
    hasSEOIssues?: boolean;
    loadTime?: number;
    missingElements?: string[];
  };
}

export class WebsiteAnalyzer {
  private browser: Browser | null = null;

  async initialize() {
    this.browser = await puppeteer.launch({
      args: chromium.args,
      defaultViewport: { width: 1920, height: 1080 },
      executablePath: await chromium.executablePath(),
      headless: true,
    });
  }

  async analyzeWebsite(url: string): Promise<AnalysisResult> {
    if (!this.browser) {
      await this.initialize();
    }

    try {
      // Normalize URL
      if (!url.startsWith('http')) {
        url = 'https://' + url;
      }

      const startTime = Date.now();
      const page = await this.browser!.newPage();

      await page.setViewport({ width: 1920, height: 1080 });
      await page.goto(url, { waitUntil: 'networkidle2', timeout: 15000 });

      const loadTime = Date.now() - startTime;

      // Get page content
      const content = await page.content();
      const $ = cheerio.load(content);

      // Extract email
      const email = this.extractEmail(content, $);

      // Analyze website quality
      const analysis = await this.performAnalysis(page, $, loadTime);

      await page.close();

      return {
        email,
        ...analysis
      };
    } catch (error) {
      console.error(`Error analyzing ${url}:`, error);
      return {
        category: "generic_poor",
        analysisDetails: {
          hasSEOIssues: true,
          missingElements: ["Unable to access website"]
        }
      };
    }
  }

  private extractEmail(content: string, $: cheerio.CheerioAPI): string | undefined {
    // Look for email patterns
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    const emails = content.match(emailRegex);

    if (emails && emails.length > 0) {
      // Filter out common false positives
      const validEmails = emails.filter(email => 
        !email.includes('example.com') &&
        !email.includes('domain.com') &&
        !email.includes('sentry') &&
        !email.includes('wixpress') &&
        !email.includes('placeholder')
      );

      return validEmails[0];
    }

    // Try to find mailto links
    const mailtoLinks = $('a[href^="mailto:"]');
    if (mailtoLinks.length > 0) {
      const href = mailtoLinks.first().attr('href');
      return href?.replace('mailto:', '');
    }

    return undefined;
  }

  private async performAnalysis(
    page: any,
    $: cheerio.CheerioAPI,
    loadTime: number
  ): Promise<Omit<AnalysisResult, 'email'>> {
    const missingElements: string[] = [];
    let hasGenericTemplate = false;
    let hasSEOIssues = false;

    // Check for generic template indicators
    const bodyText = $('body').text().toLowerCase();
    const genericIndicators = [
      'lorem ipsum',
      'example.com',
      'your company name',
      'company logo here',
      'add your content',
      'coming soon',
      'under construction'
    ];

    hasGenericTemplate = genericIndicators.some(indicator => 
      bodyText.includes(indicator)
    );

    // Check for missing SEO elements
    if (!$('title').text() || $('title').text().length < 10) {
      missingElements.push('Proper title tag');
      hasSEOIssues = true;
    }

    if (!$('meta[name="description"]').attr('content')) {
      missingElements.push('Meta description');
      hasSEOIssues = true;
    }

    if ($('h1').length === 0) {
      missingElements.push('H1 heading');
      hasSEOIssues = true;
    }

    // Check mobile responsiveness
    const viewport = $('meta[name="viewport"]').attr('content');
    const isMobileResponsive = !!viewport;

    if (!isMobileResponsive) {
      missingElements.push('Mobile viewport meta tag');
    }

    // Check for common website builders (often indicate generic templates)
    const isWix = bodyText.includes('wix') || $('script[src*="wix"]').length > 0;
    const isWordPress = $('meta[name="generator"][content*="WordPress"]').length > 0;
    const isSquarespace = bodyText.includes('squarespace') || $('script[src*="squarespace"]').length > 0;

    if (isWix || isSquarespace) {
      hasGenericTemplate = true;
    }

    // Determine category
    let category: "generic_poor" | "needs_optimization" | "good_quality";

    if (hasGenericTemplate || missingElements.length >= 3 || loadTime > 5000) {
      category = "generic_poor";
    } else if (missingElements.length > 0 || !isMobileResponsive || hasSEOIssues) {
      category = "needs_optimization";
    } else {
      category = "good_quality";
    }

    return {
      category,
      analysisDetails: {
        hasGenericTemplate,
        isMobileResponsive,
        hasSEOIssues,
        loadTime,
        missingElements: missingElements.length > 0 ? missingElements : undefined
      }
    };
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}
