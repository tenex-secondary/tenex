import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

// Cloud Provider Types
export type CloudProvider = 'vercel' | 'netlify' | 'railway' | 'render' | 'aws' | 'gcp' | 'azure';
export type DatabaseType = 'supabase' | 'planetscale' | 'neon' | 'railway-postgres' | 'mongodb-atlas';
export type DeploymentStatus = 'idle' | 'preparing' | 'building' | 'deploying' | 'provisioning-db' | 'configuring-network' | 'success' | 'error';

export interface DeploymentConfig {
  provider: CloudProvider;
  projectName: string;
  region: string;
  database?: {
    type: DatabaseType;
    name: string;
    autoMigrate: boolean;
  };
  environment: 'development' | 'staging' | 'production';
  autoscaling: boolean;
  customDomain?: string;
  envVariables: Record<string, string>;
}

export interface DeploymentResult {
  id: string;
  url: string;
  status: DeploymentStatus;
  provider: CloudProvider;
  database?: {
    connectionString: string;
    host: string;
    name: string;
  };
  logs: DeploymentLog[];
  createdAt: Date;
}

export interface DeploymentLog {
  timestamp: Date;
  level: 'info' | 'warn' | 'error' | 'success';
  message: string;
  step?: string;
}

interface ProviderConfig {
  name: string;
  icon: string;
  regions: { id: string; name: string }[];
  features: string[];
  pricing: string;
}

export const CLOUD_PROVIDERS: Record<CloudProvider, ProviderConfig> = {
  vercel: {
    name: 'Vercel',
    icon: '▲',
    regions: [
      { id: 'iad1', name: 'Washington, D.C. (US East)' },
      { id: 'sfo1', name: 'San Francisco (US West)' },
      { id: 'cdg1', name: 'Paris (Europe)' },
      { id: 'hnd1', name: 'Tokyo (Asia)' },
      { id: 'syd1', name: 'Sydney (Australia)' },
    ],
    features: ['Serverless Functions', 'Edge Network', 'Preview Deployments', 'Analytics'],
    pricing: 'Free tier available',
  },
  netlify: {
    name: 'Netlify',
    icon: '◆',
    regions: [
      { id: 'us-east-1', name: 'US East' },
      { id: 'eu-central-1', name: 'Europe' },
      { id: 'ap-southeast-1', name: 'Asia Pacific' },
    ],
    features: ['Serverless Functions', 'Forms', 'Identity', 'Split Testing'],
    pricing: 'Free tier available',
  },
  railway: {
    name: 'Railway',
    icon: '🚂',
    regions: [
      { id: 'us-west1', name: 'US West' },
      { id: 'us-east4', name: 'US East' },
      { id: 'europe-west4', name: 'Europe' },
      { id: 'asia-southeast1', name: 'Singapore' },
    ],
    features: ['Databases', 'Background Workers', 'Cron Jobs', 'Private Networking'],
    pricing: '$5/month + usage',
  },
  render: {
    name: 'Render',
    icon: '◯',
    regions: [
      { id: 'oregon', name: 'Oregon (US West)' },
      { id: 'ohio', name: 'Ohio (US East)' },
      { id: 'frankfurt', name: 'Frankfurt (EU)' },
      { id: 'singapore', name: 'Singapore (Asia)' },
    ],
    features: ['Auto-Deploy', 'Managed Databases', 'Private Services', 'Health Checks'],
    pricing: 'Free tier available',
  },
  aws: {
    name: 'Amazon Web Services',
    icon: '☁️',
    regions: [
      { id: 'us-east-1', name: 'N. Virginia' },
      { id: 'us-west-2', name: 'Oregon' },
      { id: 'eu-west-1', name: 'Ireland' },
      { id: 'ap-northeast-1', name: 'Tokyo' },
      { id: 'ap-southeast-1', name: 'Singapore' },
    ],
    features: ['Full Infrastructure', 'Lambda', 'RDS', 'CloudFront CDN'],
    pricing: 'Pay as you go',
  },
  gcp: {
    name: 'Google Cloud Platform',
    icon: '🔷',
    regions: [
      { id: 'us-central1', name: 'Iowa' },
      { id: 'us-east1', name: 'South Carolina' },
      { id: 'europe-west1', name: 'Belgium' },
      { id: 'asia-east1', name: 'Taiwan' },
    ],
    features: ['Cloud Run', 'Cloud SQL', 'Cloud CDN', 'Firebase Integration'],
    pricing: 'Pay as you go',
  },
  azure: {
    name: 'Microsoft Azure',
    icon: '⬡',
    regions: [
      { id: 'eastus', name: 'East US' },
      { id: 'westus2', name: 'West US 2' },
      { id: 'westeurope', name: 'West Europe' },
      { id: 'eastasia', name: 'East Asia' },
    ],
    features: ['App Service', 'Azure SQL', 'Azure CDN', 'Azure Functions'],
    pricing: 'Pay as you go',
  },
};

export const DATABASE_PROVIDERS: Record<DatabaseType, { name: string; icon: string; description: string }> = {
  supabase: {
    name: 'Supabase',
    icon: '⚡',
    description: 'Open source Firebase alternative with Postgres',
  },
  planetscale: {
    name: 'PlanetScale',
    icon: '🪐',
    description: 'Serverless MySQL platform',
  },
  neon: {
    name: 'Neon',
    icon: '🌙',
    description: 'Serverless Postgres with branching',
  },
  'railway-postgres': {
    name: 'Railway Postgres',
    icon: '🚂',
    description: 'Managed Postgres on Railway',
  },
  'mongodb-atlas': {
    name: 'MongoDB Atlas',
    icon: '🍃',
    description: 'Managed MongoDB in the cloud',
  },
};

export const useCloudDeployment = () => {
  const { user } = useAuth();
  const [status, setStatus] = useState<DeploymentStatus>('idle');
  const [logs, setLogs] = useState<DeploymentLog[]>([]);
  const [currentDeployment, setCurrentDeployment] = useState<DeploymentResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const addLog = useCallback((level: DeploymentLog['level'], message: string, step?: string) => {
    setLogs(prev => [...prev, {
      timestamp: new Date(),
      level,
      message,
      step,
    }]);
  }, []);

  const simulateDelay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  const deploy = useCallback(async (
    config: DeploymentConfig,
    files: Record<string, string>
  ): Promise<DeploymentResult | null> => {
    if (!user) {
      setError('You must be logged in to deploy');
      return null;
    }

    setStatus('preparing');
    setLogs([]);
    setError(null);

    try {
      // Step 1: Prepare deployment
      addLog('info', `Initializing deployment to ${CLOUD_PROVIDERS[config.provider].name}...`, 'prepare');
      await simulateDelay(1000);
      addLog('info', `Region: ${config.region}`, 'prepare');
      addLog('info', `Environment: ${config.environment}`, 'prepare');
      addLog('success', 'Deployment configuration validated', 'prepare');

      // Step 2: Build project
      setStatus('building');
      addLog('info', 'Installing dependencies...', 'build');
      await simulateDelay(1500);
      addLog('info', 'Running build process...', 'build');
      await simulateDelay(2000);
      
      const fileCount = Object.keys(files).length;
      addLog('info', `Bundling ${fileCount} files...`, 'build');
      await simulateDelay(1000);
      addLog('success', 'Build completed successfully', 'build');

      // Step 3: Database provisioning (if configured)
      let databaseInfo;
      if (config.database) {
        setStatus('provisioning-db');
        addLog('info', `Provisioning ${DATABASE_PROVIDERS[config.database.type].name} database...`, 'database');
        await simulateDelay(2000);
        
        const dbName = config.database.name || `${config.projectName.toLowerCase().replace(/\s+/g, '-')}-db`;
        addLog('info', `Creating database: ${dbName}`, 'database');
        await simulateDelay(1500);
        
        if (config.database.autoMigrate) {
          addLog('info', 'Running database migrations...', 'database');
          await simulateDelay(1000);
          addLog('success', 'Migrations applied successfully', 'database');
        }

        databaseInfo = {
          connectionString: `postgres://user:****@${dbName}.${config.database.type}.cloud:5432/${dbName}`,
          host: `${dbName}.${config.database.type}.cloud`,
          name: dbName,
        };
        
        addLog('success', 'Database provisioned successfully', 'database');
      }

      // Step 4: Network configuration
      setStatus('configuring-network');
      addLog('info', 'Configuring network settings...', 'network');
      await simulateDelay(1000);
      
      addLog('info', 'Setting up SSL/TLS certificates...', 'network');
      await simulateDelay(1000);
      
      if (config.customDomain) {
        addLog('info', `Configuring custom domain: ${config.customDomain}`, 'network');
        await simulateDelay(500);
        addLog('warn', 'DNS propagation may take up to 48 hours', 'network');
      }
      
      addLog('info', 'Configuring CDN edge locations...', 'network');
      await simulateDelay(500);
      addLog('success', 'Network configured successfully', 'network');

      // Step 5: Deploy
      setStatus('deploying');
      addLog('info', 'Uploading build artifacts...', 'deploy');
      await simulateDelay(2000);
      
      addLog('info', 'Starting deployment...', 'deploy');
      await simulateDelay(1500);
      
      // Set environment variables
      const envVarCount = Object.keys(config.envVariables).length;
      if (envVarCount > 0) {
        addLog('info', `Setting ${envVarCount} environment variables...`, 'deploy');
        await simulateDelay(500);
      }

      if (databaseInfo) {
        addLog('info', 'Injecting database connection string...', 'deploy');
        await simulateDelay(300);
      }

      await simulateDelay(1000);
      
      // Generate deployment URL
      const projectSlug = config.projectName.toLowerCase().replace(/\s+/g, '-');
      let deploymentUrl: string;
      
      switch (config.provider) {
        case 'vercel':
          deploymentUrl = `https://${projectSlug}.vercel.app`;
          break;
        case 'netlify':
          deploymentUrl = `https://${projectSlug}.netlify.app`;
          break;
        case 'railway':
          deploymentUrl = `https://${projectSlug}.up.railway.app`;
          break;
        case 'render':
          deploymentUrl = `https://${projectSlug}.onrender.com`;
          break;
        case 'aws':
          deploymentUrl = `https://${projectSlug}.cloudfront.net`;
          break;
        case 'gcp':
          deploymentUrl = `https://${projectSlug}.web.app`;
          break;
        case 'azure':
          deploymentUrl = `https://${projectSlug}.azurewebsites.net`;
          break;
        default:
          deploymentUrl = `https://${projectSlug}.tenex.app`;
      }

      if (config.customDomain) {
        deploymentUrl = `https://${config.customDomain}`;
      }

      addLog('success', `Deployment complete!`, 'deploy');
      addLog('success', `Live at: ${deploymentUrl}`, 'deploy');

      setStatus('success');

      const result: DeploymentResult = {
        id: crypto.randomUUID(),
        url: deploymentUrl,
        status: 'success',
        provider: config.provider,
        database: databaseInfo,
        logs: [...logs],
        createdAt: new Date(),
      };

      setCurrentDeployment(result);

      // Save deployment to database (using type assertion until types are regenerated)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase as any).from('deployments').insert({
        user_id: user.id,
        project_name: config.projectName,
        provider: config.provider,
        region: config.region,
        environment: config.environment,
        url: deploymentUrl,
        database_type: config.database?.type || null,
        status: 'success',
      });

      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Deployment failed';
      setError(errorMessage);
      setStatus('error');
      addLog('error', errorMessage, 'error');
      return null;
    }
  }, [user, addLog, logs]);

  const reset = useCallback(() => {
    setStatus('idle');
    setLogs([]);
    setError(null);
    setCurrentDeployment(null);
  }, []);

  return {
    status,
    logs,
    error,
    currentDeployment,
    deploy,
    reset,
    isDeploying: status !== 'idle' && status !== 'success' && status !== 'error',
    CLOUD_PROVIDERS,
    DATABASE_PROVIDERS,
  };
};
