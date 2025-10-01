import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Business } from "@shared/schema";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";

interface ResultsTableProps {
  searchId: string;
}

export function ResultsTable({ searchId }: ResultsTableProps) {
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const { data: businesses = [], isLoading } = useQuery<Business[]>({
    queryKey: ["/api/searches", searchId, "businesses", categoryFilter !== "all" ? { category: categoryFilter } : {}],
    enabled: !!searchId,
  });

  const getStatusBadgeClass = (category: string) => {
    switch (category) {
      case "generic_poor":
        return "bg-[hsl(0,84.2%,60.2%)] text-white";
      case "needs_optimization":
        return "bg-[hsl(43,74%,66%)] text-[hsl(222.2,84%,4.9%)]";
      case "good_quality":
        return "bg-[hsl(173,58%,39%)] text-white";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case "generic_poor":
        return "Generic/Poor SEO";
      case "needs_optimization":
        return "Needs Optimization";
      case "good_quality":
        return "Good Quality";
      default:
        return category;
    }
  };

  if (isLoading) {
    return (
      <div className="mb-8">
        <div className="bg-card rounded-lg border border-border p-6">
          <p className="text-muted-foreground">Loading results...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mb-8">
      <div className="bg-card rounded-lg border border-border">
        <div className="p-6 border-b border-border">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <i className="fas fa-list text-primary"></i>
              Search Results
            </h3>
            <div className="flex items-center gap-2">
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-[180px]" data-testid="select-category-filter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="needs_optimization">Needs Optimization</SelectItem>
                  <SelectItem value="generic_poor">Generic/Poor SEO</SelectItem>
                  <SelectItem value="good_quality">Good Quality</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Business Name</th>
                <th className="text-left px-4 py-3 font-medium">Website</th>
                <th className="text-left px-4 py-3 font-medium">Category</th>
                <th className="text-left px-4 py-3 font-medium">Contact</th>
                <th className="text-left px-4 py-3 font-medium">Location</th>
                <th className="text-left px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {businesses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                    No results found. Try adjusting your search criteria.
                  </td>
                </tr>
              ) : (
                businesses.map((business) => (
                  <tr key={business.id} className="hover:bg-accent" data-testid={`row-business-${business.id}`}>
                    <td className="px-4 py-3">
                      <div className="font-medium text-foreground">{business.name}</div>
                      {business.rating && (
                        <div className="text-xs text-muted-foreground">
                          {business.rating} ({business.reviewCount || 0} reviews)
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {business.website ? (
                        <a
                          href={business.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline text-xs"
                          data-testid={`link-website-${business.id}`}
                        >
                          {business.website}
                        </a>
                      ) : (
                        <span className="text-xs text-muted-foreground">No website</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-1 rounded text-xs ${getStatusBadgeClass(business.category)}`}
                        data-testid={`badge-category-${business.id}`}
                      >
                        {getCategoryLabel(business.category)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {business.email ? (
                        <div className="text-xs" data-testid={`text-email-${business.id}`}>{business.email}</div>
                      ) : (
                        <div className="text-xs text-muted-foreground">No email found</div>
                      )}
                      {business.phone ? (
                        <div className="text-xs text-muted-foreground" data-testid={`text-phone-${business.id}`}>
                          {business.phone}
                        </div>
                      ) : (
                        <div className="text-xs text-muted-foreground">No phone</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{business.location}</td>
                    <td className="px-4 py-3">
                      <button
                        className="text-primary hover:text-primary/80 mr-2"
                        title="View Details"
                        data-testid={`button-view-${business.id}`}
                      >
                        <i className="fas fa-eye"></i>
                      </button>
                      <button
                        className={`${
                          business.email
                            ? "text-muted-foreground hover:text-foreground"
                            : "text-muted-foreground opacity-50"
                        }`}
                        title={business.email ? "Send Campaign" : "No email available"}
                        disabled={!business.email}
                        data-testid={`button-email-${business.id}`}
                      >
                        <i className="fas fa-envelope"></i>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {businesses.length > 0 && (
          <div className="p-4 border-t border-border flex items-center justify-between">
            <div className="text-sm text-muted-foreground" data-testid="text-results-count">
              Showing {businesses.length} results
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
