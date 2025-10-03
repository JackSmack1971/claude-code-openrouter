# Claude Code OpenRouter

A multi-provider AI coding assistant that extends Claude Code to support OpenRouter and other AI providers.

## Features

- 🔄 **Multi-Provider Support**: Use Anthropic, OpenRouter, AWS Bedrock, or Google Vertex AI
- 💬 **Interactive Chat**: Real-time streaming responses
- ⚙️ **Easy Configuration**: Interactive setup wizard
- 🎯 **Model Flexibility**: Choose from 100+ models via OpenRouter
- 🔒 **Secure**: Environment variable support for API keys
- 📦 **Lightweight**: Minimal dependencies

## Installation

### Prerequisites

- Node.js 18.0.0 or higher
- npm or yarn

### Install Dependencies

```bash
cd claude-code-openrouter
npm install
```

## Quick Start

### 1. Configure Your Provider

Run the interactive setup wizard:

```bash
npm run dev config
```

Choose your provider and enter your API key when prompted.

### 2. Test Your Connection

```bash
npm run dev test
```

### 3. Start Chatting

```bash
npm run dev chat
```

## Usage

### Commands

#### Configure Provider
```bash
npm run dev config
```
Interactive wizard to set up your AI provider.
#### Test Connection
```bash
npm run dev test
```
Verify your API connection is working.

#### Start Chat
```bash
npm run dev chat
```
Interactive chat session with streaming responses.

#### List Models
```bash
npm run dev models
```
Show available models for your current provider.

### Environment Variables

Create a `.env` file in the project root:

```env
# OpenRouter (recommended)
OPENROUTER_API_KEY=your_key_here
OPENROUTER_MODEL=anthropic/claude-3.5-sonnet

# OR Anthropic Direct
ANTHROPIC_API_KEY=your_key_here
ANTHROPIC_MODEL=claude-3-5-sonnet-20241022

# Optional Settings
MAX_TOKENS=4096
TEMPERATURE=1.0
LOG_LEVEL=info
```

## Supported Providers

### OpenRouter (Recommended)

Access 100+ models from multiple providers through a single API.

**Setup:**
1. Get API key from https://openrouter.ai
2. Run `npm run dev config`
3. Select "OpenRouter"
4. Enter your API key

**Available Models:**
- Claude 3.5 Sonnet
- GPT-4 Turbo
- Gemini Pro
- Llama 3
- Mistral Large
- And many more...
### Anthropic

Direct access to Claude models via Anthropic API.

**Setup:**
1. Get API key from https://console.anthropic.com
2. Run `npm run dev config`
3. Select "Anthropic"
4. Enter your API key

### AWS Bedrock

Use Claude via AWS Bedrock (requires AWS credentials).

**Note:** Bedrock support is planned but not yet implemented.

### Google Vertex AI

Use Claude via Google Cloud Vertex AI.

**Note:** Vertex support is planned but not yet implemented.

## Building and Running

### Development Mode

```bash
# Watch for changes and restart
npm run watch

# Or run directly
npm run dev chat
```

### Production Build

```bash
# Build TypeScript to JavaScript
npm run build

# Run built version
npm start
```

### Install Globally

```bash
# Build and link
npm run build
npm link

# Use anywhere
claude-or chat
claude-or config
claude-or test
```
## Examples

### Basic Chat

```bash
npm run dev chat

You: Hello! Can you help me with Python?
Assistant: Hello! I'd be happy to help you with Python...
```

### Using Different Models

Edit your `.env` file:

```env
# Use GPT-4 via OpenRouter
OPENROUTER_MODEL=openai/gpt-4-turbo-preview

# Or use Claude 3 Opus
OPENROUTER_MODEL=anthropic/claude-3-opus
```

### Programmatic Usage

```typescript
import { getConfigManager } from './src/core/config-manager';
import { ProviderFactory } from './src/core/provider-factory';

const config = await getConfigManager().getProviderConfig();
const provider = ProviderFactory.createProvider(config);

const response = await provider.messages.create({
  messages: [{ role: 'user', content: 'Hello!' }],
  max_tokens: 1000,
});

console.log(response.content[0].text);
```

## Troubleshooting

### "API key not found"

Make sure you've either:
1. Run `npm run dev config` and entered your API key, OR
2. Set the appropriate environment variable in `.env`

### "Connection failed"

1. Check your API key is valid
2. Verify you have internet connectivity
3. Try running `npm run dev test` for detailed error messages
### "Module not found"

Make sure all dependencies are installed:
```bash
npm install
```

### Streaming Not Working

Some providers have different streaming implementations. If you encounter issues:
1. Check your provider's documentation
2. Try using non-streaming mode first
3. Report issues on GitHub

## Project Structure

```
claude-code-openrouter/
├── src/
│   ├── providers/       # Provider implementations
│   │   └── openrouter-client.ts
│   ├── core/           # Core functionality
│   │   ├── config-manager.ts
│   │   └── provider-factory.ts
│   ├── cli/            # Command-line interface
│   │   └── index.ts
│   └── utils/          # Utility functions
├── tests/              # Test files
├── examples/           # Usage examples
├── .env               # Environment variables
├── package.json       # Dependencies
└── tsconfig.json      # TypeScript config
```

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - See LICENSE file for details

## Acknowledgments

- Inspired by Claude Code by Anthropic
- Built with TypeScript and Node.js
- Uses OpenRouter for multi-provider access

## Support

- GitHub Issues: Report bugs and request features
- Documentation: See this README and code comments
- Community: Share your use cases and improvements

---

Built with ❤️ for the AI developer community