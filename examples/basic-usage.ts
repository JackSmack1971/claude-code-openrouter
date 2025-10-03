import { getConfigManager } from '../src/core/config-manager';
import { ProviderFactory } from '../src/core/provider-factory';

/**
 * Example: Basic usage of Claude Code OpenRouter
 */
async function basicExample() {
  console.log('🚀 Claude Code OpenRouter - Basic Example\n');

  try {
    const config = getConfigManager();
    const providerConfig = await config.getProviderConfig();
    
    console.log(`Using provider: ${providerConfig.type}`);
    console.log(`Model: ${providerConfig.model}\n`);

    const provider = ProviderFactory.createProvider(providerConfig);

    console.log('Sending message to AI...\n');
    
    const response = await provider.messages.create({
      messages: [
        {
          role: 'user',
          content: 'Write a haiku about coding',
        },
      ],
      max_tokens: 100,
    });

    console.log('Response:');
    console.log(response.content[0].text);
    console.log(`\nTokens used: ${response.usage.input_tokens + response.usage.output_tokens}`);
  } catch (error) {
    console.error('Error:', error);
  }
}

basicExample();