import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Business } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import Papa from "papaparse";

interface ExportSectionProps {
  searchId: string;
}

export function ExportSection({ searchId }: ExportSectionProps) {
  const { toast } = useToast();
  const [includeAll, setIncludeAll] = useState(true);
  const [onlyWithEmail, setOnlyWithEmail] = useState(false);
  const [onlyNeedsOptimization, setOnlyNeedsOptimization] = useState(true);
  const [campaignName, setCampaignName] = useState("");
  const [emailTemplate, setEmailTemplate] = useState("website_optimization");

  const { data: businesses = [] } = useQuery<Business[]>({
    queryKey: ["/api/searches", searchId, "businesses"],
    enabled: !!searchId,
  });

  const getFilteredBusinesses = () => {
    let filtered = [...businesses];

    if (!includeAll) {
      if (onlyWithEmail) {
        filtered = filtered.filter((b) => !!b.email);
      }
      if (onlyNeedsOptimization) {
        filtered = filtered.filter((b) => b.category === "needs_optimization");
      }
    }

    return filtered;
  };

  const handleExportCSV = () => {
    const filtered = getFilteredBusinesses();

    if (filtered.length === 0) {
      toast({
        title: "No Data",
        description: "No businesses match your export criteria.",
        variant: "destructive",
      });
      return;
    }

    const csvData = filtered.map((business) => ({
      "Business Name": business.name,
      "Website URL": business.website || "",
      Category: business.category,
      Email: business.email || "",
      Phone: business.phone || "",
      Location: business.location,
      Rating: business.rating || "",
      "Review Count": business.reviewCount || 0,
    }));

    const csv = Papa.unparse(csvData);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);

    link.setAttribute("href", url);
    link.setAttribute("download", `leads_export_${new Date().toISOString().split("T")[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast({
      title: "Export Successful",
      description: `Exported ${filtered.length} businesses to CSV.`,
    });
  };

  const handleSetupCampaign = () => {
    const filtered = getFilteredBusinesses().filter((b) => !!b.email);

    if (filtered.length === 0) {
      toast({
        title: "No Email Addresses",
        description: "No businesses with email addresses match your criteria.",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Campaign Setup",
      description: `Campaign "${campaignName || "Untitled"}" ready for ${filtered.length} leads. Integration with email service would be implemented here.`,
    });
  };

  const qualifiedLeadsCount = getFilteredBusinesses().filter((b) => !!b.email).length;

  return (
    <div className="mb-8">
      <div className="bg-card rounded-lg border border-border p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
          <i className="fas fa-download text-primary"></i>
          Export & Campaign Setup
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="font-medium text-foreground mb-3">Export Options</h4>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={includeAll}
                  onCheckedChange={(checked) => setIncludeAll(!!checked)}
                  data-testid="checkbox-include-all"
                />
                <label className="text-sm">Include all businesses</label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={onlyWithEmail}
                  onCheckedChange={(checked) => setOnlyWithEmail(!!checked)}
                  disabled={includeAll}
                  data-testid="checkbox-only-email"
                />
                <label className="text-sm">Only with email addresses</label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={onlyNeedsOptimization}
                  onCheckedChange={(checked) => setOnlyNeedsOptimization(!!checked)}
                  disabled={includeAll}
                  data-testid="checkbox-only-needs-optimization"
                />
                <label className="text-sm">Only "Needs Optimization" category</label>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <Button
                className="w-full"
                onClick={handleExportCSV}
                data-testid="button-export-csv"
              >
                <i className="fas fa-download mr-2"></i>
                Export to CSV
              </Button>
              <Button
                className="w-full"
                variant="secondary"
                onClick={() => {
                  toast({
                    title: "Coming Soon",
                    description: "Google Sheets integration will be available in a future update.",
                  });
                }}
                data-testid="button-export-sheets"
              >
                <i className="fab fa-google mr-2"></i>
                Export to Google Sheets
              </Button>
            </div>
          </div>

          <div>
            <h4 className="font-medium text-foreground mb-3">Email Campaign</h4>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Campaign Name</label>
                <Input
                  placeholder="Chicago Dental Leads - Website Optimization"
                  value={campaignName}
                  onChange={(e) => setCampaignName(e.target.value)}
                  data-testid="input-campaign-name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Email Template</label>
                <Select value={emailTemplate} onValueChange={setEmailTemplate}>
                  <SelectTrigger data-testid="select-email-template">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="website_optimization">Website Optimization Offer</SelectItem>
                    <SelectItem value="seo_audit">SEO Audit Proposal</SelectItem>
                    <SelectItem value="local_search">Local Search Enhancement</SelectItem>
                    <SelectItem value="custom">Custom Template</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <Button
                className="w-full bg-[hsl(173,58%,39%)] hover:bg-[hsl(173,58%,39%)]/90 text-white"
                onClick={handleSetupCampaign}
                data-testid="button-setup-campaign"
              >
                <i className="fas fa-envelope mr-2"></i>
                Setup Email Campaign
              </Button>
              <div className="text-xs text-muted-foreground text-center">
                Will send to{" "}
                <span className="font-semibold" data-testid="text-qualified-leads-count">
                  {qualifiedLeadsCount} qualified leads
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
