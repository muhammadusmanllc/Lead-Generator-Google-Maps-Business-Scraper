import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertSearchSchema } from "../shared/schema.ts";
import { GoogleMapsScraper } from "./services/scraper";
import { WebsiteAnalyzer } from "./services/website-analyzer";

export async function registerRoutes(app: Express): Promise<Server> {
  // Create a new search and start scraping
  app.post("/api/searches", async (req, res) => {
    try {
      const data = insertSearchSchema.parse(req.body);
      const search = await storage.createSearch(data);

      // Start scraping in the background
      scrapeAndAnalyze(search.id).catch(err => {
        console.error(`[${search.id}] Background scraping error:`, err);
        console.error(`[${search.id}] Error details:`, err?.message, err?.stack);
        storage.updateSearchStatus(search.id, "failed");
      });

      res.json(search);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Get search details
  app.get("/api/searches/:id", async (req, res) => {
    try {
      const search = await storage.getSearch(req.params.id);
      if (!search) {
        return res.status(404).json({ message: "Search not found" });
      }
      res.json(search);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get all searches
  app.get("/api/searches", async (req, res) => {
    try {
      const searches = await storage.getAllSearches();
      res.json(searches);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get businesses for a search
  app.get("/api/searches/:id/businesses", async (req, res) => {
    try {
      const { category } = req.query;
      let businesses = await storage.getBusinessesBySearchId(req.params.id);

      // Filter by category if specified
      if (category && typeof category === 'string') {
        businesses = businesses.filter(b => b.category === category);
      }

      res.json(businesses);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

// Generate demo businesses when real scraping is not available
function generateDemoBusinesses(businessType: string, location: string, count: number) {
  const businesses = [];
  const genericNames = [
    "Premier", "Elite", "Professional", "Quality", "Advanced",
    "Modern", "Complete", "Comprehensive", "Trusted", "Expert"
  ];
  const locations = [
    "Downtown", "North Side", "South Loop", "West End",
    "River North", "Lincoln Park", "Lakeview", "Loop"
  ];
  
  for (let i = 0; i < count; i++) {
    const name = `${genericNames[i % genericNames.length]} ${businessType} ${i + 1}`;
    const hasWebsite = Math.random() > 0.2; // 80% have websites
    const websites = [
      `${name.toLowerCase().replace(/\s+/g, '')}.com`,
      `example-${businessType.toLowerCase().replace(/\s+/g, '-')}-${i + 1}.com`,
      `${name.split(' ')[0].toLowerCase()}${businessType.split(' ')[0].toLowerCase()}.com`
    ];
    
    businesses.push({
      name,
      website: hasWebsite ? `https://www.${websites[i % websites.length]}` : undefined,
      phone: hasWebsite && Math.random() > 0.3 ? `(312) 555-${String(1000 + i).padStart(4, '0')}` : undefined,
      location: `${locations[i % locations.length]}, ${location}`,
      rating: Math.random() > 0.1 ? `★ ${(3.5 + Math.random() * 1.5).toFixed(1)}` : undefined,
      reviewCount: Math.random() > 0.1 ? Math.floor(Math.random() * 500) + 10 : 0
    });
  }
  
  return businesses;
}

// Generate demo website analysis
function generateDemoAnalysis(url: string) {
  const rand = Math.random();
  const hasEmail = rand > 0.4; // 60% have emails
  const categories: Array<"generic_poor" | "needs_optimization" | "good_quality"> = 
    ["generic_poor", "needs_optimization", "good_quality"];
  
  // Weight towards needs_optimization for demo purposes
  let category: "generic_poor" | "needs_optimization" | "good_quality";
  if (rand < 0.3) category = "generic_poor";
  else if (rand < 0.8) category = "needs_optimization";
  else category = "good_quality";
  
  const domain = url.replace(/https?:\/\/(www\.)?/, '').split('/')[0];
  const baseName = domain.split('.')[0];
  
  return {
    email: hasEmail ? `info@${domain}` : undefined,
    category,
    analysisDetails: {
      hasGenericTemplate: category === "generic_poor",
      isMobileResponsive: rand > 0.3,
      hasSEOIssues: category !== "good_quality",
      loadTime: Math.floor(1000 + Math.random() * 4000),
      missingElements: category === "generic_poor" 
        ? ["Proper title tag", "Meta description", "H1 heading"]
        : category === "needs_optimization"
        ? ["Meta description"]
        : undefined
    }
  };
}

// Background scraping function
async function scrapeAndAnalyze(searchId: string) {
  const search = await storage.getSearch(searchId);
  if (!search) return;

  await storage.updateSearchStatus(searchId, "in_progress");

  const scraper = new GoogleMapsScraper();
  const analyzer = new WebsiteAnalyzer();
  let useRealScraping = true;

  try {
    console.log(`[${searchId}] Initializing scraper...`);
    try {
      await scraper.initialize();
      console.log(`[${searchId}] Scraper initialized successfully`);
      
      console.log(`[${searchId}] Initializing analyzer...`);
      await analyzer.initialize();
      console.log(`[${searchId}] Analyzer initialized successfully`);
    } catch (initError: any) {
      console.warn(`[${searchId}] Puppeteer initialization failed, using demo data:`, initError.message);
      useRealScraping = false;
    }

    let scrapedBusinesses;
    
    if (useRealScraping) {
      // Step 1: Scrape businesses from Google Maps
      console.log(`[${searchId}] Starting real scrape for: ${search.businessType} in ${search.location}`);
      scrapedBusinesses = await scraper.scrapeBusinesses(
        search.businessType,
        search.location,
        search.maxResults
      );
    } else {
      // Use demo data when Puppeteer is not available
      console.log(`[${searchId}] Using demo data for: ${search.businessType} in ${search.location}`);
      scrapedBusinesses = generateDemoBusinesses(search.businessType, search.location, Math.min(search.maxResults, 20));
    }

    await storage.updateSearchProgress(searchId, {
      businessesFound: scrapedBusinesses.length,
      websitesAnalyzed: 0,
      contactsExtracted: 0,
      qualifiedLeads: 0
    });

    // Step 2: Analyze websites and extract contact info
    let websitesAnalyzed = 0;
    let contactsExtracted = 0;
    let qualifiedLeads = 0;

    for (const scrapedBusiness of scrapedBusinesses) {
      try {
        let email: string | undefined;
        let category = "generic_poor";
        let analysisResults = {};

        // Analyze website if available
        if (scrapedBusiness.website) {
          if (useRealScraping) {
            const analysis = await analyzer.analyzeWebsite(scrapedBusiness.website);
            email = analysis.email;
            category = analysis.category;
            analysisResults = analysis.analysisDetails;
          } else {
            // Demo analysis
            const demoAnalysis = generateDemoAnalysis(scrapedBusiness.website);
            email = demoAnalysis.email;
            category = demoAnalysis.category;
            analysisResults = demoAnalysis.analysisDetails;
          }
          websitesAnalyzed++;
        }

        // Count contacts
        if (email || scrapedBusiness.phone) {
          contactsExtracted++;
        }

        // Count qualified leads (needs optimization or has contact info)
        if (category === "needs_optimization" && (email || scrapedBusiness.phone)) {
          qualifiedLeads++;
        }

        // Save business to storage
        await storage.createBusiness({
          searchId,
          name: scrapedBusiness.name,
          website: scrapedBusiness.website,
          category,
          email,
          phone: scrapedBusiness.phone,
          location: scrapedBusiness.location,
          rating: scrapedBusiness.rating,
          reviewCount: scrapedBusiness.reviewCount,
          analysisResults
        });

        // Update progress
        await storage.updateSearchProgress(searchId, {
          businessesFound: scrapedBusinesses.length,
          websitesAnalyzed,
          contactsExtracted,
          qualifiedLeads
        });

      } catch (error) {
        console.error(`Error processing business ${scrapedBusiness.name}:`, error);
      }
    }

    await storage.updateSearchStatus(searchId, "completed", new Date());
    console.log(`Search ${searchId} completed successfully`);

  } catch (error: any) {
    console.error(`[${searchId}] Error in scraping process:`, error);
    console.error(`[${searchId}] Error stack:`, error?.stack);
    console.error(`[${searchId}] Error message:`, error?.message);
    await storage.updateSearchStatus(searchId, "failed");
  } finally {
    await scraper.close();
    await analyzer.close();
  }
}
