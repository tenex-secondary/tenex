import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import {
  useCloudDeployment,
  CloudProvider,
  DatabaseType,
  DeploymentConfig,
  CLOUD_PROVIDERS,
  DATABASE_PROVIDERS,
} from "@/hooks/useCloudDeployment";
import {
  Cloud,
  Database,
  Globe,
  Server,
  Rocket,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Info,
  ExternalLink,
  Copy,
  Check,
  Settings,
  Zap,
  Shield,
  Network,
} from "lucide-react";
import { toast } from "sonner";

interface CloudDeploymentPanelProps {
  isOpen: boolean;
  onClose: () => void;
  projectName: string;
  files: Record<string, string>;
  className?: string;
}

export const CloudDeploymentPanel = ({
  isOpen,
  onClose,
  projectName,
  files,
  className,
}: CloudDeploymentPanelProps) => {
  const {
    status,
    logs,
    error,
    currentDeployment,
    deploy,
    reset,
    isDeploying,
  } = useCloudDeployment();

  const [selectedProvider, setSelectedProvider] = useState<CloudProvider>("vercel");
  const [selectedRegion, setSelectedRegion] = useState<string>(
    CLOUD_PROVIDERS.vercel.regions[0].id
  );
  const [environment, setEnvironment] = useState<"development" | "staging" | "production">("production");
  const [enableDatabase, setEnableDatabase] = useState(false);
  const [databaseType, setDatabaseType] = useState<DatabaseType>("supabase");
  const [databaseName, setDatabaseName] = useState("");
  const [autoMigrate, setAutoMigrate] = useState(true);
  const [autoscaling, setAutoscaling] = useState(false);
  const [customDomain, setCustomDomain] = useState("");
  const [envVars, setEnvVars] = useState<{ key: string; value: string }[]>([
    { key: "", value: "" },
  ]);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedDbString, setCopiedDbString] = useState(false);

  const handleProviderChange = (provider: CloudProvider) => {
    setSelectedProvider(provider);
    setSelectedRegion(CLOUD_PROVIDERS[provider].regions[0].id);
  };

  const addEnvVar = () => {
    setEnvVars([...envVars, { key: "", value: "" }]);
  };

  const removeEnvVar = (index: number) => {
    setEnvVars(envVars.filter((_, i) => i !== index));
  };

  const updateEnvVar = (index: number, field: "key" | "value", value: string) => {
    const updated = [...envVars];
    updated[index][field] = value;
    setEnvVars(updated);
  };

  const handleDeploy = async () => {
    const config: DeploymentConfig = {
      provider: selectedProvider,
      projectName,
      region: selectedRegion,
      environment,
      autoscaling,
      customDomain: customDomain || undefined,
      envVariables: envVars.reduce((acc, { key, value }) => {
        if (key && value) acc[key] = value;
        return acc;
      }, {} as Record<string, string>),
    };

    if (enableDatabase) {
      config.database = {
        type: databaseType,
        name: databaseName || `${projectName.toLowerCase().replace(/\s+/g, "-")}-db`,
        autoMigrate,
      };
    }

    const result = await deploy(config, files);
    if (result) {
      toast.success("Deployment successful!", {
        description: `Your app is live at ${result.url}`,
      });
    }
  };

  const handleCopyUrl = async () => {
    if (currentDeployment?.url) {
      await navigator.clipboard.writeText(currentDeployment.url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    }
  };

  const handleCopyDbString = async () => {
    if (currentDeployment?.database?.connectionString) {
      await navigator.clipboard.writeText(currentDeployment.database.connectionString);
      setCopiedDbString(true);
      setTimeout(() => setCopiedDbString(false), 2000);
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case "success":
        return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      case "error":
        return <AlertCircle className="h-5 w-5 text-red-500" />;
      default:
        return <Loader2 className="h-5 w-5 animate-spin text-zinc-400" />;
    }
  };

  const getStatusText = () => {
    switch (status) {
      case "preparing":
        return "Preparing deployment...";
      case "building":
        return "Building project...";
      case "deploying":
        return "Deploying to cloud...";
      case "provisioning-db":
        return "Provisioning database...";
      case "configuring-network":
        return "Configuring network...";
      case "success":
        return "Deployment successful!";
      case "error":
        return "Deployment failed";
      default:
        return "Ready to deploy";
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className={cn(
        "flex flex-col h-full bg-background border-l border-border",
        className
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-secondary/30">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-black">
            <Cloud className="h-4 w-4 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-semibold">Cloud Deployment</h3>
            <p className="text-xs text-muted-foreground">
              Deploy your project to the cloud
            </p>
          </div>
        </div>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Content */}
      {status === "idle" ? (
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-6">
            {/* Provider Selection */}
            <div className="space-y-3">
              <Label className="text-sm font-medium flex items-center gap-2">
                <Server className="h-4 w-4 text-muted-foreground" />
                Cloud Provider
              </Label>
              <div className="grid grid-cols-2 gap-2">
                {(Object.entries(CLOUD_PROVIDERS) as [CloudProvider, typeof CLOUD_PROVIDERS[CloudProvider]][]).map(
                  ([key, provider]) => (
                    <button
                      key={key}
                      onClick={() => handleProviderChange(key)}
                      className={cn(
                        "flex items-center gap-2 p-3 rounded-lg border transition-all",
                        selectedProvider === key
                          ? "border-zinc-500 bg-zinc-800/50"
                          : "border-border hover:border-border/80 hover:bg-secondary/50"
                      )}
                    >
                      <span className="text-lg">{provider.icon}</span>
                      <div className="text-left">
                        <p className="text-sm font-medium">{provider.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {provider.pricing}
                        </p>
                      </div>
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Region Selection */}
            <div className="space-y-2">
              <Label className="text-sm font-medium flex items-center gap-2">
                <Globe className="h-4 w-4 text-muted-foreground" />
                Region
              </Label>
              <Select value={selectedRegion} onValueChange={setSelectedRegion}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a region" />
                </SelectTrigger>
                <SelectContent>
                  {CLOUD_PROVIDERS[selectedProvider].regions.map((region) => (
                    <SelectItem key={region.id} value={region.id}>
                      {region.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Environment */}
            <div className="space-y-2">
              <Label className="text-sm font-medium flex items-center gap-2">
                <Settings className="h-4 w-4 text-muted-foreground" />
                Environment
              </Label>
              <Select
                value={environment}
                onValueChange={(v) => setEnvironment(v as typeof environment)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="development">Development</SelectItem>
                  <SelectItem value="staging">Staging</SelectItem>
                  <SelectItem value="production">Production</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Database Section */}
            <div className="space-y-3 p-4 rounded-lg border border-border bg-secondary/20">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium flex items-center gap-2">
                  <Database className="h-4 w-4 text-muted-foreground" />
                  Database
                </Label>
                <Switch checked={enableDatabase} onCheckedChange={setEnableDatabase} />
              </div>

              {enableDatabase && (
                <div className="space-y-3 pt-2">
                  <Select
                    value={databaseType}
                    onValueChange={(v) => setDatabaseType(v as DatabaseType)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.entries(DATABASE_PROVIDERS) as [DatabaseType, typeof DATABASE_PROVIDERS[DatabaseType]][]).map(
                        ([key, db]) => (
                          <SelectItem key={key} value={key}>
                            <span className="flex items-center gap-2">
                              <span>{db.icon}</span>
                              <span>{db.name}</span>
                            </span>
                          </SelectItem>
                        )
                      )}
                    </SelectContent>
                  </Select>

                  <Input
                    placeholder="Database name (optional)"
                    value={databaseName}
                    onChange={(e) => setDatabaseName(e.target.value)}
                  />

                  <div className="flex items-center justify-between">
                    <Label className="text-xs text-muted-foreground">
                      Auto-run migrations
                    </Label>
                    <Switch checked={autoMigrate} onCheckedChange={setAutoMigrate} />
                  </div>
                </div>
              )}
            </div>

            {/* Advanced Options */}
            <Tabs defaultValue="network" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="network" className="text-xs">
                  <Network className="h-3 w-3 mr-1" />
                  Network
                </TabsTrigger>
                <TabsTrigger value="env" className="text-xs">
                  <Shield className="h-3 w-3 mr-1" />
                  Env Vars
                </TabsTrigger>
              </TabsList>

              <TabsContent value="network" className="space-y-3 mt-3">
                <div className="space-y-2">
                  <Label className="text-xs">Custom Domain</Label>
                  <Input
                    placeholder="your-domain.com"
                    value={customDomain}
                    onChange={(e) => setCustomDomain(e.target.value)}
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg border border-border">
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Autoscaling</p>
                      <p className="text-xs text-muted-foreground">
                        Scale automatically with traffic
                      </p>
                    </div>
                  </div>
                  <Switch checked={autoscaling} onCheckedChange={setAutoscaling} />
                </div>
              </TabsContent>

              <TabsContent value="env" className="space-y-3 mt-3">
                {envVars.map((envVar, index) => (
                  <div key={index} className="flex gap-2">
                    <Input
                      placeholder="KEY"
                      value={envVar.key}
                      onChange={(e) => updateEnvVar(index, "key", e.target.value)}
                      className="flex-1 font-mono text-xs"
                    />
                    <Input
                      placeholder="value"
                      value={envVar.value}
                      onChange={(e) => updateEnvVar(index, "value", e.target.value)}
                      className="flex-1 font-mono text-xs"
                      type="password"
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9"
                      onClick={() => removeEnvVar(index)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={addEnvVar}
                >
                  Add Variable
                </Button>
              </TabsContent>
            </Tabs>

            {/* Provider Features */}
            <div className="p-3 rounded-lg bg-secondary/30 space-y-2">
              <p className="text-xs font-medium text-muted-foreground">
                Included with {CLOUD_PROVIDERS[selectedProvider].name}:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {CLOUD_PROVIDERS[selectedProvider].features.map((feature) => (
                  <Badge key={feature} variant="secondary" className="text-xs">
                    {feature}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </ScrollArea>
      ) : (
        /* Deployment Progress */
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-4">
            {/* Status Header */}
            <div className="flex items-center gap-3 p-4 rounded-lg border border-border bg-secondary/20">
              {getStatusIcon()}
              <div className="flex-1">
                <p className="text-sm font-medium">{getStatusText()}</p>
                {currentDeployment?.url && (
                  <p className="text-xs text-muted-foreground">
                    {currentDeployment.url}
                  </p>
                )}
              </div>
            </div>

            {/* Success Panel */}
            {status === "success" && currentDeployment && (
              <div className="space-y-3 p-4 rounded-lg border border-green-500/50 bg-green-500/10">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-green-400">
                    🎉 Deployment Live!
                  </p>
                  <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                    {currentDeployment.provider}
                  </Badge>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">URL</Label>
                  <div className="flex gap-2">
                    <Input
                      readOnly
                      value={currentDeployment.url}
                      className="flex-1 font-mono text-xs"
                    />
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={handleCopyUrl}
                          >
                            {copiedUrl ? (
                              <Check className="h-4 w-4 text-green-500" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Copy URL</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => window.open(currentDeployment.url, "_blank")}
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {currentDeployment.database && (
                  <div className="space-y-2 pt-2 border-t border-border">
                    <Label className="text-xs text-muted-foreground">
                      Database Connection
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        readOnly
                        value={currentDeployment.database.connectionString}
                        className="flex-1 font-mono text-xs"
                        type="password"
                      />
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={handleCopyDbString}
                            >
                              {copiedDbString ? (
                                <Check className="h-4 w-4 text-green-500" />
                              ) : (
                                <Copy className="h-4 w-4" />
                              )}
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Copy connection string</TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Error Panel */}
            {status === "error" && error && (
              <div className="p-4 rounded-lg border border-red-500/50 bg-red-500/10">
                <p className="text-sm text-red-400">{error}</p>
              </div>
            )}

            {/* Deployment Logs */}
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">
                Deployment Logs
              </Label>
              <div className="rounded-lg border border-border bg-[#1e1e1e] p-3 max-h-[300px] overflow-y-auto">
                {logs.map((log, index) => (
                  <div
                    key={index}
                    className={cn(
                      "flex items-start gap-2 text-xs font-mono py-1",
                      log.level === "error" && "text-red-400",
                      log.level === "warn" && "text-yellow-400",
                      log.level === "success" && "text-green-400",
                      log.level === "info" && "text-muted-foreground"
                    )}
                  >
                    <span className="text-muted-foreground/50 flex-shrink-0">
                      {log.timestamp.toLocaleTimeString()}
                    </span>
                    <span
                      className={cn(
                        "flex-shrink-0 w-5",
                        log.level === "success" && "text-green-500",
                        log.level === "error" && "text-red-500",
                        log.level === "warn" && "text-yellow-500"
                      )}
                    >
                      {log.level === "success"
                        ? "✓"
                        : log.level === "error"
                        ? "✗"
                        : log.level === "warn"
                        ? "!"
                        : "→"}
                    </span>
                    <span>{log.message}</span>
                  </div>
                ))}
                {isDeploying && (
                  <div className="flex items-center gap-2 text-xs font-mono py-1 text-zinc-400">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    <span>Processing...</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </ScrollArea>
      )}

      {/* Footer */}
      <div className="p-4 border-t border-border bg-secondary/20">
        {status === "idle" ? (
          <Button
            onClick={handleDeploy}
            className="w-full bg-black hover:bg-zinc-800"
          >
            <Rocket className="h-4 w-4 mr-2" />
            Deploy to {CLOUD_PROVIDERS[selectedProvider].name}
          </Button>
        ) : status === "success" || status === "error" ? (
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={reset}>
              New Deployment
            </Button>
            {status === "success" && (
              <Button
                className="flex-1 bg-black hover:bg-zinc-800"
                onClick={() => window.open(currentDeployment?.url, "_blank")}
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Open Site
              </Button>
            )}
          </div>
        ) : (
          <Button disabled className="w-full">
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Deploying...
          </Button>
        )}
      </div>
    </div>
  );
};

export default CloudDeploymentPanel;
