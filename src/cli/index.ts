#!/usr/bin/env node
import { Command } from 'commander';
import * as dotenv from 'dotenv';
import { getConfigManager } from '../core/config-manager';
import { ProviderFactory, getAvailableModels } from '../core/provider-factory';
import * as readline from 'readline';

dotenv.config();

const program = new Command();

program
  .name('claude-or')
  .description('Claude Code with OpenRouter support - Multi-provider AI coding assistant')
  .version('1.0.0');

program
  .command('config')
  .description('Interactive configuration wizard')
  .action(async () => {
    try {
      const config = getConfigManager();
      await config.runSetupWizard();
    } catch (error) {
      console.error('❌ Configuration failed:', error);
      process.exit(1);
    }
  });

program
  .command('test')
  .description('Test API connection')
  .action(async () => {
    console.log('🔍 Testing API connection...\n');
    
    try {
      const config = getConfigManager();
      const providerConfig = await config.getProviderConfig();
      
      console.log(`Provider: ${providerConfig.type}`);
      console.log(`Model: ${providerConfig.model}\n`);
      
      const result = await ProviderFactory.testProvider(providerConfig);
      
      if (result.success) {
        console.log('✅ Connection successful!');
      } else {
        console.log(`❌ Connection failed: ${result.error}`);
        process.exit(1);
      }
    } catch (error: any) {
      console.error('❌ Test failed:', error.message);
      process.exit(1);
    }
  });

program
  .command('models')
  .description('List available models for current provider')
  .action(async () => {
    try {
      const config = getConfigManager();
      const providerConfig = await config.getProviderConfig();
      const models = await getAvailableModels(providerConfig.type);
      
      console.log(`\n📋 Available models for ${providerConfig.type}:\n`);
      models.forEach((model, index) => {
        const marker = model === providerConfig.model ? ' (current)' : '';
        console.log(`  ${index + 1}. ${model}${marker}`);
      });
      console.log();
    } catch (error: any) {
      console.error('❌ Failed to list models:', error.message);
      process.exit(1);
    }
  });

program
  .command('chat')
  .description('Start interactive chat session')
  .action(async () => {
    try {
      const config = getConfigManager();
      const providerConfig = await config.getProviderConfig();
      const provider = ProviderFactory.createProvider(providerConfig);
      
      console.log('\n🤖 Claude Code (OpenRouter Edition)');
      console.log(`Provider: ${provider.provider}`);
      console.log(`Model: ${provider.model}`);
      console.log('\nType your message (or "exit" to quit, "clear" to reset conversation)\n');
      
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
        prompt: 'You: ',
      });
      
      const messages: any[] = [];
      
      rl.prompt();
      
      rl.on('line', async (input: string) => {
        const trimmedInput = input.trim();
        
        if (trimmedInput.toLowerCase() === 'exit') {
          console.log('\nGoodbye! 👋\n');
          rl.close();
          process.exit(0);
        }
        
        if (trimmedInput.toLowerCase() === 'clear') {
          messages.length = 0;
          console.log('\n🔄 Conversation cleared\n');
          rl.prompt();
          return;
        }
        if (!trimmedInput) {
          rl.prompt();
          return;
        }
        
        messages.push({ role: 'user', content: trimmedInput });
        
        try {
          process.stdout.write('\nAssistant: ');
          
          let fullResponse = '';
          for await (const chunk of provider.messages.stream({
            messages,
            max_tokens: 4096,
          })) {
            if (chunk.type === 'content_block_delta' && chunk.delta?.text) {
              process.stdout.write(chunk.delta.text);
              fullResponse += chunk.delta.text;
            }
          }
          
          messages.push({ role: 'assistant', content: fullResponse });
          console.log('\n');
          rl.prompt();
        } catch (error: any) {
          console.error(`\n❌ Error: ${error.message}\n`);
          rl.prompt();
        }
      });
      
      rl.on('close', () => {
        console.log('\nGoodbye! 👋\n');
        process.exit(0);
      });
    } catch (error: any) {
      console.error('❌ Failed to start chat:', error.message);
      process.exit(1);
    }
  });

program.parse();