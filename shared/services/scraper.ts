import puppeteer, { Browser, Page } from "puppeteer-core";
import chromium from "@sparticuz/chromium";

export interface BusinessResult {
  name: string;
  website?: string;
  phone?: string;
  location: string;
  rating?: string;
  reviewCount?: number;
}

export class GoogleMapsScraper {
  private browser: Browser | null = null;

  async initialize() {
    this.browser = await puppeteer.launch({
      args: chromium.args,
      defaultViewport: { width: 1920, height: 1080 },
      executablePath: await chromium.executablePath(),
      headless: true,
    });
  }

  async scrapeBusinesses(
    businessType: string,
    location: string,
    maxResults: number
  ): Promise<BusinessResult[]> {
    if (!this.browser) {
      await this.initialize();
    }

    const page = await this.browser!.newPage();
    const results: BusinessResult[] = [];

    try {
      const searchQuery = `${businessType} in ${location}`;
      const encodedQuery = encodeURIComponent(searchQuery);
      const url = `https://www.google.com/maps/search/${encodedQuery}`;

      await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
      await new Promise(resolve => setTimeout(resolve, 3000));

      // Scroll to load more results
      const scrollContainer = await page.$('div[role="feed"]');
      if (scrollContainer) {
        for (let i = 0; i < Math.ceil(maxResults / 20); i++) {
          await page.evaluate((container) => {
            const element = document.querySelector('div[role="feed"]');
            if (element) {
              element.scrollTop = element.scrollHeight;
            }
          }, scrollContainer);
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      }

      // Extract business information
      const businesses = await page.evaluate((limit) => {
        const items = Array.from(document.querySelectorAll('div[role="feed"] > div > div > a'));
        const results: any[] = [];

        for (const item of items.slice(0, limit)) {
          try {
            const nameEl = item.querySelector('div[class*="fontHeadlineSmall"]');
            const ratingEl = item.querySelector('span[role="img"]');
            const reviewEl = item.querySelector('span[class*="fontBodyMedium"]');

            const name = nameEl?.textContent?.trim() || '';
            const ratingText = ratingEl?.getAttribute('aria-label') || '';
            const rating = ratingText.match(/[\d.]+/)?.[0] || '';
            const reviewCount = reviewEl?.textContent?.match(/\((\d+)\)/)?.[1] || '0';

            if (name) {
              results.push({
                name,
                rating: rating ? `★ ${rating}` : undefined,
                reviewCount: reviewCount ? parseInt(reviewCount) : 0,
                location: '',
                website: undefined,
                phone: undefined
              });
            }
          } catch (err) {
            console.error('Error parsing business item:', err);
          }
        }

        return results;
      }, maxResults);

      // Click on each business to get detailed information
      for (let i = 0; i < Math.min(businesses.length, maxResults); i++) {
        try {
          const items = await page.$$('div[role="feed"] > div > div > a');
          if (items[i]) {
            await items[i].click();
            await new Promise(resolve => setTimeout(resolve, 2000));

            const details = await page.evaluate(() => {
              const websiteEl = document.querySelector('a[data-item-id="authority"]');
              const phoneEl = document.querySelector('button[data-item-id^="phone"]');
              const addressEl = document.querySelector('button[data-item-id="address"]');

              return {
                website: websiteEl?.getAttribute('href') || undefined,
                phone: phoneEl?.getAttribute('aria-label')?.replace(/^Call\s+/i, '') || undefined,
                location: addressEl?.getAttribute('aria-label')?.replace(/^Address:\s+/i, '') || ''
              };
            });

            businesses[i] = { ...businesses[i], ...details };
          }
        } catch (err) {
          console.error(`Error getting details for business ${i}:`, err);
        }
      }

      results.push(...businesses);
    } catch (error) {
      console.error('Scraping error:', error);
      throw new Error('Failed to scrape Google Maps');
    } finally {
      await page.close();
    }

    return results;
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}
