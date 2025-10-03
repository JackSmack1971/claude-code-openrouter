import fetch from 'node-fetch';

/**
 * OpenRouter API Client
 * Implements Claude-compatible interface for OpenRouter
 */

export interface OpenRouterConfig {
  apiKey: string;
  baseUrl?: string;
  defaultModel?: string;
  siteName?: string;
  siteUrl?: string;
}

export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface StreamChunk {
  type: 'content_block_delta' | 'message_start' | 'message_delta' | 'message_stop';
  delta?: {
    type: 'text_delta';
    text: string;
  };
  message?: {
    id: string;
    model: string;
    role: string;
    content: any[];
  };
}

export interface OpenRouterResponse {
  id: string;
  model: string;
  created: number;
  choices: Array<{
    index: number;
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}
export class OpenRouterClient {
  private config: Required<OpenRouterConfig>;

  constructor(config: OpenRouterConfig) {
    this.config = {
      apiKey: config.apiKey,
      baseUrl: config.baseUrl || 'https://openrouter.ai/api/v1',
      defaultModel: config.defaultModel || 'anthropic/claude-3.5-sonnet',
      siteName: config.siteName || 'Claude Code Fork',
      siteUrl: config.siteUrl || 'http://localhost:3000',
    };
  }

  /**
   * Create a message (non-streaming)
   * Mimics Anthropic's messages.create() API
   */
  async createMessage(params: {
    model?: string;
    messages: Message[];
    max_tokens?: number;
    temperature?: number;
    system?: string;
  }): Promise<any> {
    const model = params.model || this.config.defaultModel;

    const requestBody: any = {
      model: model,
      messages: params.messages,
      max_tokens: params.max_tokens || 4096,
      temperature: params.temperature || 1,
      stream: false,
    };
    // Add system message if provided
    if (params.system) {
      requestBody.messages = [
        { role: 'system', content: params.system },
        ...params.messages,
      ];
    }

    const response = await fetch(`${this.config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': this.config.siteUrl,
        'X-Title': this.config.siteName,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`OpenRouter API Error: ${response.status} - ${error}`);
    }

    const data: OpenRouterResponse = await response.json() as OpenRouterResponse;
    return this.transformToClaudeFormat(data);
  }
  /**
   * Create a streaming message
   * Mimics Anthropic's messages.stream() API
   */
  async *streamMessage(params: {
    model?: string;
    messages: Message[];
    max_tokens?: number;
    temperature?: number;
    system?: string;
  }): AsyncGenerator<StreamChunk> {
    const model = params.model || this.config.defaultModel;

    const requestBody: any = {
      model: model,
      messages: params.messages,
      max_tokens: params.max_tokens || 4096,
      temperature: params.temperature || 1,
      stream: true,
    };

    // Add system message if provided
    if (params.system) {
      requestBody.messages = [
        { role: 'system', content: params.system },
        ...params.messages,
      ];
    }
    const response = await fetch(`${this.config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': this.config.siteUrl,
        'X-Title': this.config.siteName,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`OpenRouter API Error: ${response.status} - ${error}`);
    }

    // Yield message_start event
    yield {
      type: 'message_start',
      message: {
        id: `msg_${Date.now()}`,
        model: model,
        role: 'assistant',
        content: [],
      },
    };

    // Process SSE stream
    if (!response.body) {
      throw new Error('Response body is null');
    }
    let buffer = '';
    const decoder = new TextDecoder();

    for await (const chunk of response.body) {
      buffer += decoder.decode(chunk, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data === '[DONE]') {
            continue;
          }

          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content;

            if (content) {
              yield {
                type: 'content_block_delta',
                delta: {
                  type: 'text_delta',
                  text: content,
                },
              };
            }
          } catch (e) {
            // Ignore parse errors for malformed chunks
          }
        }
      }
    }
    // Yield message_stop event
    yield {
      type: 'message_stop',
    };
  }

  /**
   * Transform OpenRouter response to Claude-compatible format
   */
  private transformToClaudeFormat(response: OpenRouterResponse): any {
    return {
      id: response.id,
      type: 'message',
      role: 'assistant',
      content: [
        {
          type: 'text',
          text: response.choices[0]?.message?.content || '',
        },
      ],
      model: response.model,
      stop_reason: response.choices[0]?.finish_reason || 'end_turn',
      stop_sequence: null,
      usage: {
        input_tokens: response.usage.prompt_tokens,
        output_tokens: response.usage.completion_tokens,
      },
    };
  }
  /**
   * List available models from OpenRouter
   */
  async listModels(): Promise<any[]> {
    const response = await fetch(`${this.config.baseUrl}/models`, {
      headers: {
        'Authorization': `Bearer ${this.config.apiKey}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch models: ${response.status}`);
    }

    const data: any = await response.json();
    return data.data || [];
  }

  /**
   * Get model details
   */
  async getModelInfo(modelId: string): Promise<any> {
    const models = await this.listModels();
    return models.find((m) => m.id === modelId);
  }
}

/**
 * Factory function to create OpenRouter client
 */
export function createOpenRouterClient(config: OpenRouterConfig): OpenRouterClient {
  return new OpenRouterClient(config);
}
/**
 * Convenience wrapper that mimics Anthropic SDK structure
 */
export class OpenRouterAnthropic {
  public messages: {
    create: (params: any) => Promise<any>;
    stream: (params: any) => AsyncGenerator<StreamChunk>;
  };

  constructor(config: OpenRouterConfig) {
    const client = new OpenRouterClient(config);

    this.messages = {
      create: (params) => client.createMessage(params),
      stream: (params) => client.streamMessage(params),
    };
  }
}
