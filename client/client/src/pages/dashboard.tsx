import { useState } from "react";
import { SearchForm } from "@/components/search-form";
import { ProgressSection } from "@/components/progress-section";
import { ResultsTable } from "@/components/results-table";
import { ExportSection } from "@/components/export-section";
import { useQuery } from "@tanstack/react-query";
import type { Search } from "@shared/schema";

export default function Dashboard() {
  const [activeSearchId, setActiveSearchId] = useState<string | null>(null);

  const { data: searches } = useQuery<Search[]>({
    queryKey: ["/api/searches"],
    refetchInterval: 5000, // Poll every 5 seconds for updates
  });

  const latestSearch = searches?.[0];
  const currentSearchId = activeSearchId || latestSearch?.id;

  const handleSearchCreated = (searchId: string) => {
    setActiveSearchId(searchId);
  };

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <div className="w-64 bg-card border-r border-border flex flex-col">
        <div className="p-6 border-b border-border">
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
            <i className="fas fa-search text-primary"></i>
            Lead Generator
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Google Maps Business Scraper</p>
        </div>

        <nav className="flex-1 p-4">
          <ul className="space-y-2">
            <li>
              <a
                href="#"
                className="flex items-center gap-3 px-3 py-2 rounded-md bg-primary text-primary-foreground font-medium"
                data-testid="nav-search"
              >
                <i className="fas fa-search"></i>
                Search & Scrape
              </a>
            </li>
            <li>
              <a
                href="#"
                className="flex items-center gap-3 px-3 py-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent"
                data-testid="nav-results"
              >
                <i className="fas fa-list"></i>
                Results
              </a>
            </li>
            <li>
              <a
                href="#"
                className="flex items-center gap-3 px-3 py-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent"
                data-testid="nav-exports"
              >
                <i className="fas fa-download"></i>
                Exports
              </a>
            </li>
            <li>
              <a
                href="#"
                className="flex items-center gap-3 px-3 py-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent"
                data-testid="nav-settings"
              >
                <i className="fas fa-cog"></i>
                Settings
              </a>
            </li>
          </ul>
        </nav>

        <div className="p-4 border-t border-border">
          <div className="text-xs text-muted-foreground">
            <p>
              Last updated: <span data-testid="text-last-update">
                {latestSearch ? new Date(latestSearch.createdAt).toLocaleTimeString() : 'N/A'}
              </span>
            </p>
            <p>
              Total leads:{" "}
              <span className="font-semibold text-foreground" data-testid="text-total-leads">
                {searches?.reduce((sum, s) => sum + (s.progress?.qualifiedLeads || 0), 0) || 0}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="bg-card border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-foreground">Business Search Dashboard</h2>
              <p className="text-muted-foreground">Find and analyze local businesses for lead generation</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                className="px-4 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors"
                data-testid="button-history"
              >
                <i className="fas fa-history mr-2"></i>
                Search History
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-6 overflow-auto">
          <SearchForm onSearchCreated={handleSearchCreated} />
          
          {currentSearchId && (
            <>
              <ProgressSection searchId={currentSearchId} />
              <ResultsTable searchId={currentSearchId} />
              <ExportSection searchId={currentSearchId} />
            </>
          )}
        </main>
      </div>
    </div>
  );
}
