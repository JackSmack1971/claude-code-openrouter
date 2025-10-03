import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

/**
 * Configuration Manager for Claude Code with OpenRouter
 * Manages API provider selection and credentials
 */

export interface ProviderConfig {
  type: 'anthropic' | 'openrouter' | 'bedrock' | 'vertex';
  apiKey?: string;
  apiUrl?: string;
  model?: string;
  siteName?: string;
  siteUrl?: string;
}

export interface ClaudeCodeConfig {
  provider: ProviderConfig;
  features?: {
    streaming?: boolean;
    thinking?: boolean;
    autoSave?: boolean;
  };
  limits?: {
    maxTokens?: number;
    temperature?: number;
  };
  hooks?: {
    PreToolUse?: any[];
    PostToolUse?: any[];
  };
}
export class ConfigManager {
  private configPath: string;
  private config: ClaudeCodeConfig | null = null;

  constructor(customPath?: string) {
    this.configPath = customPath || this.getDefaultConfigPath();
  }

  /**
   * Get default config directory path
   */
  private getDefaultConfigPath(): string {
    const homeDir = os.homedir();
    const configDir = process.env.CLAUDE_CONFIG_DIR || path.join(homeDir, '.claude-or');
    
    // Ensure directory exists
    if (!fs.existsSync(configDir)) {
      fs.mkdirSync(configDir, { recursive: true });
    }
    
    return path.join(configDir, 'config.json');
  }

  /**
   * Load configuration from file
   */
  async loadConfig(): Promise<ClaudeCodeConfig> {
    try {
      if (fs.existsSync(this.configPath)) {
        const data = fs.readFileSync(this.configPath, 'utf-8');
        this.config = JSON.parse(data);
        return this.config!;
      }
    } catch (error) {
      console.warn(`Failed to load config from ${this.configPath}:`, error);
    }

    return this.getDefaultConfig();
  }
  /**
   * Save configuration to file
   */
  async saveConfig(config: ClaudeCodeConfig): Promise<void> {
    try {
      const configDir = path.dirname(this.configPath);
      
      if (!fs.existsSync(configDir)) {
        fs.mkdirSync(configDir, { recursive: true });
      }

      fs.writeFileSync(this.configPath, JSON.stringify(config, null, 2), 'utf-8');
      this.config = config;
      console.log(`✅ Configuration saved to ${this.configPath}`);
    } catch (error) {
      throw new Error(`Failed to save config: ${error}`);
    }
  }

  /**
   * Get default configuration
   */
  private getDefaultConfig(): ClaudeCodeConfig {
    return {
      provider: {
        type: 'anthropic',
        apiKey: process.env.ANTHROPIC_API_KEY || '',
        model: 'claude-3-5-sonnet-20241022',
      },
      features: {
        streaming: true,
        thinking: false,
        autoSave: true,
      },
      limits: {
        maxTokens: 4096,
        temperature: 1,
      },
    };
  }
  /**
   * Get provider configuration from environment or config file
   */
  async getProviderConfig(): Promise<ProviderConfig> {
    const config = await this.loadConfig();

    // Priority: Environment variables > Config file
    if (process.env.OPENROUTER_API_KEY) {
      return {
        type: 'openrouter',
        apiKey: process.env.OPENROUTER_API_KEY,
        apiUrl: process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1',
        model: process.env.OPENROUTER_MODEL || 'anthropic/claude-3.5-sonnet',
        siteName: process.env.OPENROUTER_SITE_NAME || 'Claude Code Fork',
        siteUrl: process.env.OPENROUTER_SITE_URL || 'http://localhost:3000',
      };
    }

    if (process.env.ANTHROPIC_API_KEY) {
      return {
        type: 'anthropic',
        apiKey: process.env.ANTHROPIC_API_KEY,
        model: process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-20241022',
      };
    }

    return config.provider;
  }

  /**
   * Update provider configuration
   */
  async updateProvider(providerConfig: Partial<ProviderConfig>): Promise<void> {
    const config = await this.loadConfig();
    config.provider = { ...config.provider, ...providerConfig };
    await this.saveConfig(config);
  }
  /**
   * Interactive setup wizard
   */
  async runSetupWizard(): Promise<void> {
    const prompts = require('prompts');

    console.log('\n🎯 Claude Code OpenRouter - Setup Wizard\n');

    const { provider } = await prompts({
      type: 'select',
      name: 'provider',
      message: 'Choose your AI provider:',
      choices: [
        { title: 'OpenRouter (Multi-provider)', value: 'openrouter' },
        { title: 'Anthropic (Claude API)', value: 'anthropic' },
        { title: 'AWS Bedrock', value: 'bedrock' },
        { title: 'Google Vertex AI', value: 'vertex' },
      ],
    });

    let providerConfig: ProviderConfig;

    switch (provider) {
      case 'openrouter':
        providerConfig = await this.setupOpenRouter(prompts);
        break;
      case 'anthropic':
        providerConfig = await this.setupAnthropic(prompts);
        break;
      case 'bedrock':
        providerConfig = await this.setupBedrock(prompts);
        break;
      case 'vertex':
        providerConfig = await this.setupVertex(prompts);
        break;
      default:
        throw new Error('Invalid provider');
    }
    const config: ClaudeCodeConfig = {
      provider: providerConfig,
      features: {
        streaming: true,
        thinking: false,
        autoSave: true,
      },
      limits: {
        maxTokens: 4096,
        temperature: 1,
      },
    };

    await this.saveConfig(config);
    console.log('\n✅ Configuration complete! You can now use Claude Code.\n');
  }

  private async setupOpenRouter(prompts: any): Promise<ProviderConfig> {
    console.log('\n📝 Setting up OpenRouter...\n');
    
    const answers = await prompts([
      {
        type: 'password',
        name: 'apiKey',
        message: 'Enter your OpenRouter API key:',
        validate: (value: string) => value.length > 0 || 'API key is required',
      },
      {
        type: 'text',
        name: 'model',
        message: 'Enter model name:',
        initial: 'anthropic/claude-3.5-sonnet',
      },
    ]);

    return {
      type: 'openrouter',
      apiKey: answers.apiKey,
      apiUrl: 'https://openrouter.ai/api/v1',
      model: answers.model,
      siteName: 'Claude Code Fork',
      siteUrl: 'http://localhost:3000',
    };
  }
  private async setupAnthropic(prompts: any): Promise<ProviderConfig> {
    console.log('\n📝 Setting up Anthropic...\n');
    
    const answers = await prompts([
      {
        type: 'password',
        name: 'apiKey',
        message: 'Enter your Anthropic API key:',
        validate: (value: string) => value.length > 0 || 'API key is required',
      },
      {
        type: 'text',
        name: 'model',
        message: 'Enter model name:',
        initial: 'claude-3-5-sonnet-20241022',
      },
    ]);

    return {
      type: 'anthropic',
      apiKey: answers.apiKey,
      model: answers.model,
    };
  }

  private async setupBedrock(prompts: any): Promise<ProviderConfig> {
    console.log('\n📝 Setting up AWS Bedrock...\n');
    console.log('Ensure AWS credentials are configured via AWS CLI or environment variables.\n');
    
    const answers = await prompts({
      type: 'text',
      name: 'model',
      message: 'Enter model name:',
      initial: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
    });

    return {
      type: 'bedrock',
      model: answers.model,
    };
  }
  private async setupVertex(prompts: any): Promise<ProviderConfig> {
    console.log('\n📝 Setting up Google Vertex AI...\n');
    console.log('Ensure Google Cloud credentials are configured.\n');
    
    const answers = await prompts({
      type: 'text',
      name: 'model',
      message: 'Enter model name:',
      initial: 'claude-3-5-sonnet@20241022',
    });

    return {
      type: 'vertex',
      model: answers.model,
    };
  }

  /**
   * Validate configuration
   */
  async validateConfig(): Promise<{ valid: boolean; errors: string[] }> {
    const config = await this.loadConfig();
    const errors: string[] = [];

    if (!config.provider) {
      errors.push('Provider configuration is missing');
    } else {
      if (['anthropic', 'openrouter'].includes(config.provider.type)) {
        if (!config.provider.apiKey) {
          errors.push(`API key is required for ${config.provider.type}`);
        }
      }

      if (!config.provider.model) {
        errors.push('Model name is required');
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  getCurrentConfig(): ClaudeCodeConfig | null {
    return this.config;
  }
}

let globalConfigManager: ConfigManager | null = null;

export function getConfigManager(): ConfigManager {
  if (!globalConfigManager) {
    globalConfigManager = new ConfigManager();
  }
  return globalConfigManager;
}

export async function loadConfig(): Promise<ClaudeCodeConfig> {
  return getConfigManager().loadConfig();
}

export async function getProviderConfig(): Promise<ProviderConfig> {
  return getConfigManager().getProviderConfig();
}
