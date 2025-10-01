import { useQuery } from "@tanstack/react-query";
import type { Search } from "@shared/schema";

interface ProgressSectionProps {
  searchId: string;
}

export function ProgressSection({ searchId }: ProgressSectionProps) {
  const { data: search } = useQuery<Search>({
    queryKey: ["/api/searches", searchId],
    refetchInterval: 2000, // Poll every 2 seconds
  });

  if (!search || search.status === "pending") {
    return null;
  }

  const progress = search.progress || {
    businessesFound: 0,
    websitesAnalyzed: 0,
    contactsExtracted: 0,
    qualifiedLeads: 0,
  };

  const scrapingProgress = 100;
  const analysisProgress = progress.businessesFound > 0
    ? Math.round((progress.websitesAnalyzed / progress.businessesFound) * 100)
    : 0;
  const extractionProgress = progress.businessesFound > 0
    ? Math.round((progress.contactsExtracted / progress.businessesFound) * 100)
    : 0;

  return (
    <div className="mb-8">
      <div className="bg-card rounded-lg border border-border p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
          <i className="fas fa-chart-line text-primary"></i>
          Search Progress
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="text-center" data-testid="stat-businesses-found">
            <div className="text-2xl font-bold text-foreground">{progress.businessesFound}</div>
            <div className="text-sm text-muted-foreground">Businesses Found</div>
          </div>
          <div className="text-center" data-testid="stat-websites-analyzed">
            <div className="text-2xl font-bold text-foreground">{progress.websitesAnalyzed}</div>
            <div className="text-sm text-muted-foreground">Websites Analyzed</div>
          </div>
          <div className="text-center" data-testid="stat-contacts-extracted">
            <div className="text-2xl font-bold text-foreground">{progress.contactsExtracted}</div>
            <div className="text-sm text-muted-foreground">Contacts Extracted</div>
          </div>
          <div className="text-center" data-testid="stat-qualified-leads">
            <div className="text-2xl font-bold text-foreground">{progress.qualifiedLeads}</div>
            <div className="text-sm text-muted-foreground">Qualified Leads</div>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span>Google Maps Scraping</span>
            <span className="text-primary font-medium">
              {search.status === "completed" ? "Complete" : "In Progress"}
            </span>
          </div>
          <div className="w-full bg-muted rounded-full h-2">
            <div
              className="h-2 rounded-full bg-gradient-to-r from-primary to-[hsl(173,58%,39%)]"
              style={{ width: `${scrapingProgress}%` }}
              data-testid="progress-scraping"
            ></div>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span>Website Discovery & Analysis</span>
            <span className="text-primary font-medium">
              {analysisProgress}% ({progress.websitesAnalyzed}/{progress.businessesFound})
            </span>
          </div>
          <div className="w-full bg-muted rounded-full h-2">
            <div
              className="h-2 rounded-full bg-gradient-to-r from-primary to-[hsl(173,58%,39%)]"
              style={{ width: `${analysisProgress}%` }}
              data-testid="progress-analysis"
            ></div>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span>Contact Information Extraction</span>
            <span className="text-primary font-medium">
              {extractionProgress}% ({progress.contactsExtracted}/{progress.businessesFound})
            </span>
          </div>
          <div className="w-full bg-muted rounded-full h-2">
            <div
              className="h-2 rounded-full bg-gradient-to-r from-primary to-[hsl(173,58%,39%)]"
              style={{ width: `${extractionProgress}%` }}
              data-testid="progress-extraction"
            ></div>
          </div>
        </div>
      </div>
    </div>
  );
}
