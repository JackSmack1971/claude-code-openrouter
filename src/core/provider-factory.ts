import Anthropic from '@anthropic-ai/sdk';
import { OpenRouterAnthropic } from '../providers/openrouter-client';
import { ProviderConfig } from './config-manager';

export interface AIProvider {
  messages: {
    create(params: MessageCreateParams): Promise<any>;
    stream(params: MessageCreateParams): AsyncGenerator<any>;
  };
  provider: string;
  model: string;
}

export interface MessageCreateParams {
  model?: string;
  messages: Array<{
    role: 'user' | 'assistant' | 'system';
    content: string;
  }>;
  max_tokens?: number;
  temperature?: number;
  system?: string;
  stream?: boolean;
}

export class ProviderFactory {
  static createProvider(config: ProviderConfig): AIProvider {
    switch (config.type) {
      case 'anthropic':
        return this.createAnthropicProvider(config);
      case 'openrouter':
        return this.createOpenRouterProvider(config);
      case 'bedrock':
        return this.createBedrockProvider(config);
      case 'vertex':
        return this.createVertexProvider(config);
      default:
        throw new Error(`Unsupported provider type: ${config.type}`);
    }
  }
  private static createAnthropicProvider(config: ProviderConfig): AIProvider {
    if (!config.apiKey) {
      throw new Error('Anthropic API key is required');
    }

    const client = new Anthropic({
      apiKey: config.apiKey,
    });

    return {
      messages: {
        create: async (params: MessageCreateParams) => {
          return await client.messages.create({
            model: params.model || config.model || 'claude-3-5-sonnet-20241022',
            max_tokens: params.max_tokens || 4096,
            messages: params.messages,
            system: params.system,
            temperature: params.temperature,
          });
        },
        stream: async function* (params: MessageCreateParams) {
          const stream = await client.messages.create({
            model: params.model || config.model || 'claude-3-5-sonnet-20241022',
            max_tokens: params.max_tokens || 4096,
            messages: params.messages,
            system: params.system,
            temperature: params.temperature,
            stream: true,
          });

          for await (const chunk of stream) {
            yield chunk;
          }
        },
      },
      provider: 'anthropic',
      model: config.model || 'claude-3-5-sonnet-20241022',
    };
  }
  private static createOpenRouterProvider(config: ProviderConfig): AIProvider {
    if (!config.apiKey) {
      throw new Error('OpenRouter API key is required');
    }

    const client = new OpenRouterAnthropic({
      apiKey: config.apiKey,
      baseUrl: config.apiUrl || 'https://openrouter.ai/api/v1',
      defaultModel: config.model || 'anthropic/claude-3.5-sonnet',
      siteName: config.siteName || 'Claude Code Fork',
      siteUrl: config.siteUrl || 'http://localhost:3000',
    });

    return {
      messages: {
        create: async (params: MessageCreateParams) => {
          return await client.messages.create(params);
        },
        stream: async function* (params: MessageCreateParams) {
          const stream = client.messages.stream(params);
          for await (const chunk of stream) {
            yield chunk;
          }
        },
      },
      provider: 'openrouter',
      model: config.model || 'anthropic/claude-3.5-sonnet',
    };
  }
  private static createBedrockProvider(config: ProviderConfig): AIProvider {
    throw new Error('AWS Bedrock provider not yet implemented. Install @aws-sdk/client-bedrock-runtime to use this provider.');
  }

  private static createVertexProvider(config: ProviderConfig): AIProvider {
    throw new Error('Google Vertex AI provider not yet implemented. Install @anthropic-ai/vertex-sdk to use this provider.');
  }

  static async testProvider(config: ProviderConfig): Promise<{ success: boolean; error?: string }> {
    try {
      const provider = this.createProvider(config);
      
      const response = await provider.messages.create({
        messages: [{ role: 'user', content: 'Hello, respond with just "OK"' }],
        max_tokens: 10,
      });

      if (response && response.content) {
        return { success: true };
      } else {
        return { success: false, error: 'Invalid response from provider' };
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }
}

export async function getAvailableModels(providerType: string): Promise<string[]> {
  switch (providerType) {
    case 'anthropic':
      return [
        'claude-3-5-sonnet-20241022',
        'claude-3-5-haiku-20241022',
        'claude-3-opus-20240229',
        'claude-3-sonnet-20240229',
        'claude-3-haiku-20240307',
      ];
    
    case 'openrouter':
      return [
        'anthropic/claude-3.5-sonnet',
        'anthropic/claude-3-opus',
        'anthropic/claude-3-sonnet',
        'anthropic/claude-3-haiku',
        'openai/gpt-4-turbo-preview',
        'openai/gpt-4',
        'openai/gpt-3.5-turbo',
        'google/gemini-pro',
        'meta-llama/llama-3-70b-instruct',
        'mistralai/mistral-large',
      ];
    
    case 'bedrock':
      return [
        'anthropic.claude-3-5-sonnet-20241022-v2:0',
        'anthropic.claude-3-5-haiku-20241022-v1:0',
        'anthropic.claude-3-opus-20240229-v1:0',
      ];
    
    case 'vertex':
      return [
        'claude-3-5-sonnet@20241022',
        'claude-3-5-haiku@20241022',
        'claude-3-opus@20240229',
      ];
    
    default:
      return [];
  }
}

export function getModelDisplayName(model: string): string {
  const displayNames: Record<string, string> = {
    'claude-3-5-sonnet-20241022': 'Claude 3.5 Sonnet',
    'claude-3-5-haiku-20241022': 'Claude 3.5 Haiku',
    'anthropic/claude-3.5-sonnet': 'Claude 3.5 Sonnet (OpenRouter)',
    'openai/gpt-4-turbo-preview': 'GPT-4 Turbo',
    'google/gemini-pro': 'Gemini Pro',
  };
  return displayNames[model] || model;
}
