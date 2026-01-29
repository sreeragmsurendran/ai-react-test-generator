# Quick Start Guide: AI React Test Generator

## 🚀 Get Up and Running in 5 Minutes

### Step 1: Setup Project Structure (1 min)

Create your extension directory:
```bash
mkdir ai-react-test-generator
cd ai-react-test-generator
mkdir src media
```

### Step 2: Initialize Project (1 min)

```bash
npm init -y
npm install --save-dev typescript @types/node @types/vscode vsce
npm install @anthropic-ai/sdk @babel/parser @babel/traverse @babel/types
```

### Step 3: Add Files (1 min)

Copy these files to your project:
- `package.json` - Extension manifest
- `tsconfig.json` - TypeScript config
- `src/extension.ts` - Main entry point
- `src/analyzer.ts` - Component analyzer
- `src/generator.ts` - AI test generator
- `src/config.ts` - Configuration manager

### Step 4: Compile (30 sec)

```bash
npx tsc -p ./
```

### Step 5: Test Locally (1.5 min)

1. Open the project in Cursor/VS Code
2. Press F5 to launch Extension Development Host
3. Open any React component
4. Right-click → "Generate Tests for Component"

## 📦 Project Structure

```
ai-react-test-generator/
├── src/
│   ├── extension.ts       # Main extension logic
│   ├── analyzer.ts        # Component analysis
│   ├── generator.ts       # AI test generation
│   ├── config.ts          # Configuration management
│   └── utils.ts          # Helper utilities (optional)
├── media/
│   └── icon.png          # Extension icon
├── out/                  # Compiled JavaScript (generated)
├── package.json          # Extension manifest
├── tsconfig.json         # TypeScript configuration
└── README.md            # Documentation
```

## 🔑 Get Your API Key

1. Go to https://console.anthropic.com/
2. Sign up or log in
3. Navigate to API Keys
4. Create a new API key
5. Copy the key (starts with `sk-ant-...`)

## ⚡ Quick Test

### 1. Create a Test Component

```typescript
// MyButton.tsx
import React from 'react';

interface MyButtonProps {
  label: string;
  onClick: () => void;
}

export const MyButton: React.FC<MyButtonProps> = ({ label, onClick }) => {
  return <button onClick={onClick}>{label}</button>;
};
```

### 2. Generate Tests

1. Open `MyButton.tsx`
2. Right-click → "Generate Tests for Component"
3. Wait 5-10 seconds
4. Test file created in `__tests__/MyButton.test.tsx`

### 3. Run Tests

```bash
npm test
```

## 🎨 Customize for Your Team

### Option 1: Workspace Settings

Create `.vscode/settings.json`:
```json
{
  "reactTestGenerator.framework": "jest",
  "reactTestGenerator.testLocation": "__tests__",
  "reactTestGenerator.includeAccessibilityTests": true
}
```

### Option 2: Project Config

Create `.cursor/test-generator.json`:
```json
{
  "framework": "jest",
  "testingLibrary": "react-testing-library",
  "testLocation": "__tests__",
  "filePattern": "{componentName}.test.tsx",
  "coverage": {
    "statements": 80,
    "branches": 80
  },
  "customInstructions": [
    "Always use userEvent instead of fireEvent",
    "Mock all API calls using MSW",
    "Include at least one accessibility test per component"
  ]
}
```

## 🔧 Common Commands

### Development
```bash
# Compile TypeScript
npm run compile

# Watch mode (auto-compile on changes)
npm run watch

# Run tests
npm test
```

### Publishing
```bash
# Package extension
npm run package

# Publish to marketplace
npm run publish
```

## 🐛 Troubleshooting

### "Command not found"
**Solution:** Restart Cursor after installing

### "API key invalid"
**Solution:** Check API key in Settings → React Test Generator

### "Cannot find module"
**Solution:** Run `npm install` in extension directory

### Tests don't run
**Solution:** Install test dependencies in your React project:
```bash
npm install --save-dev @testing-library/react @testing-library/jest-dom jest
```

## 📈 Advanced Usage

### Multi-File Test Generation

Select multiple files in explorer, right-click → "Generate Tests"

### Custom Prompts

Modify `src/generator.ts` - `buildPrompt()` method to add custom instructions

### CI/CD Integration

Add to your GitHub Actions:
```yaml
- name: Generate Missing Tests
  run: |
    cursor --command reactTestGenerator.generateTests
    npm test
```

## 💡 Tips for Best Results

1. **Keep Components Small**: Better analysis = better tests
2. **Use TypeScript**: Type information helps generate better tests
3. **Follow Conventions**: Consistent naming helps the AI understand patterns
4. **Review Generated Tests**: AI is smart but not perfect
5. **Provide Examples**: The extension learns from existing tests

## 🎯 Next Steps

1. ✅ Install the extension
2. ✅ Set up API key
3. ✅ Generate your first test
4. 📚 Read the full documentation
5. 🚀 Share with your team
6. ⭐ Star the repository

## 📚 Resources

- [Full Documentation](./README.md)
- [API Reference](./docs/api.md)
- [Examples](./examples/)
- [Video Tutorial](https://youtube.com/...)
- [Blog Post](https://blog.example.com/...)

## 🤝 Contributing

Want to improve the extension?

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📞 Support

- **Issues**: GitHub Issues
- **Questions**: GitHub Discussions
- **Email**: support@yourextension.com
- **Discord**: [Join our server](https://discord.gg/...)

---

**Ready to generate some tests?** 🚀

Press F5 and start building!
