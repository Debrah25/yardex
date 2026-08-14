"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, RefreshCw, Info, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";
import {
  getFeatureFlags,
  toggleFeatureFlag,
  initializeFeatureFlagsAction,
} from "@/lib/actions";
import { FEATURE_CATEGORIES, type FeatureFlagKey } from "@/lib/feature-flags";

interface FeatureFlag {
  id: string;
  key: string;
  name: string;
  description: string | null;
  isEnabled: boolean;
  isSystem: boolean;
  category: string;
  branchOverrides: {
    id: string;
    branchId: string;
    isEnabled: boolean;
    branch: {
      id: string;
      name: string;
    };
  }[];
}

export function FeatureFlagsManager() {
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [initializing, setInitializing] = useState(false);

  useEffect(() => {
    const loadFlags = async () => {
      setLoading(true);
      const result = await getFeatureFlags();
      if (result.success && result.data) {
        setFlags(result.data);
      } else {
        toast.error(result.error || "Failed to load feature flags");
      }
      setLoading(false);
    };
    
    loadFlags();
  }, []);

  const loadFlags = async () => {
    setLoading(true);
    const result = await getFeatureFlags();
    if (result.success && result.data) {
      setFlags(result.data);
    } else {
      toast.error(result.error || "Failed to load feature flags");
    }
    setLoading(false);
  };

  const handleToggle = async (key: string, currentValue: boolean) => {
    setUpdating(key);
    const result = await toggleFeatureFlag(key as FeatureFlagKey, !currentValue);
    
    if (result.success) {
      toast.success(`Feature ${!currentValue ? "enabled" : "disabled"}`);
      await loadFlags();
    } else {
      toast.error(result.error || "Failed to update feature flag");
    }
    
    setUpdating(null);
  };

  const handleInitialize = async () => {
    setInitializing(true);
    const result = await initializeFeatureFlagsAction();
    
    if (result.success) {
      toast.success(`Initialized ${result.data?.count} feature flags`);
      await loadFlags();
    } else {
      toast.error(result.error || "Failed to initialize feature flags");
    }
    
    setInitializing(false);
  };

  const groupedFlags = flags.reduce((acc, flag) => {
    if (!acc[flag.category]) {
      acc[flag.category] = [];
    }
    acc[flag.category].push(flag);
    return acc;
  }, {} as Record<string, FeatureFlag[]>);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (flags.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Feature Flags</CardTitle>
          <CardDescription>
            No feature flags found. Initialize the system to create default feature flags.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={handleInitialize} disabled={initializing}>
            {initializing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Initialize Feature Flags
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Feature Flags</h2>
          <p className="text-muted-foreground">
            Control which features are enabled system-wide
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={loadFlags}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={handleInitialize} disabled={initializing}>
            {initializing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Re-initialize
          </Button>
        </div>
      </div>

      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          System-wide flags apply to all branches unless overridden at the branch level.
          Changes take effect immediately with a 1-minute cache.
        </AlertDescription>
      </Alert>

      <Tabs defaultValue={Object.keys(FEATURE_CATEGORIES)[0]} className="space-y-4">
        <TabsList>
          {Object.keys(FEATURE_CATEGORIES).map((category) => (
            <TabsTrigger key={category} value={category}>
              {category}
            </TabsTrigger>
          ))}
        </TabsList>

        {Object.entries(FEATURE_CATEGORIES).map(([category]) => (
          <TabsContent key={category} value={category} className="space-y-4">
            {groupedFlags[category]?.map((flag) => (
              <Card key={flag.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-base">{flag.name}</CardTitle>
                        {flag.isSystem && (
                          <Badge variant="secondary" className="text-xs">
                            System
                          </Badge>
                        )}
                        {flag.isEnabled ? (
                          <CheckCircle2 className="h-4 w-4 text-green-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-gray-400" />
                        )}
                      </div>
                      <CardDescription className="text-sm">
                        {flag.description}
                      </CardDescription>
                      <div className="text-xs text-muted-foreground font-mono">
                        {flag.key}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={flag.isEnabled}
                        onCheckedChange={() => handleToggle(flag.key, flag.isEnabled)}
                        disabled={updating === flag.key}
                      />
                      {updating === flag.key && (
                        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                      )}
                    </div>
                  </div>
                </CardHeader>
                {flag.branchOverrides.length > 0 && (
                  <CardContent className="pt-0">
                    <div className="text-xs text-muted-foreground mb-2">
                      Branch Overrides:
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {flag.branchOverrides.map((override) => (
                        <Badge
                          key={override.id}
                          variant={override.isEnabled ? "default" : "secondary"}
                        >
                          {override.branch.name}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                )}
              </Card>
            ))}
            {!groupedFlags[category] && (
              <div className="text-center py-8 text-muted-foreground">
                No features in this category
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
