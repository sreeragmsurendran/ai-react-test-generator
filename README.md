# AI React Test Generator - Cursor Extension

Automatically generate comprehensive React unit tests using AI (Claude). This extension analyzes your React components and generates high-quality, maintainable test files following best practices.

## 🌟 Features

- **Intelligent Component Analysis**: Automatically extracts props, state, hooks, methods, and more
- **AI-Powered Generation**: Uses Claude AI to generate comprehensive, context-aware tests
- **Framework Support**: Works with Jest and Vitest
- **Testing Library Integration**: Supports React Testing Library and Enzyme
- **Customizable**: Adapts to your project's testing patterns and conventions
- **Context-Aware**: Learns from existing tests in your project
- **Accessibility Testing**: Automatically includes accessibility checks
- **Edge Cases**: Generates tests for error states, loading states, and edge cases
- **Mock Generation**: Intelligently creates mocks for APIs and dependencies

## 📋 Prerequisites

- Node.js 16+ and npm/yarn
- Cursor IDE (or VS Code)
- Anthropic API key ([Get one here](https://console.anthropic.com/))

## 🚀 Installation

### Option 1: From Cursor Marketplace (Recommended)

1. Open Cursor
2. Go to Extensions (Ctrl+Shift+X / Cmd+Shift+X)
3. Search for "AI React Test Generator"
4. Click Install

### Option 2: From Source

1. Clone this repository:
```bash
git clone https://github.com/yourusername/ai-react-test-generator.git
cd ai-react-test-generator
```

2. Install dependencies:
```bash
npm install
```

3. Compile the extension:
```bash
npm run compile
```

4. Package the extension:
```bash
npm run package
```

5. Install the .vsix file:
   - Open Cursor
   - Go to Extensions
   - Click "..." menu → "Install from VSIX"
   - Select the generated .vsix file

## ⚙️ Configuration

### 1. Set Your API Key

**Method 1: Via Command Palette**
1. Press `Ctrl+Shift+P` (or `Cmd+Shift+P` on Mac)
2. Type "React Test Generator: Configure"
3. Select "Set API Key"
4. Enter your Anthropic API key

**Method 2: Via Settings**
1. Open Settings (File → Preferences → Settings)
2. Search for "React Test Generator"
3. Enter your API key in the "Api Key" field

### 2. Configure Settings (Optional)

The extension works great with defaults, but you can customize:

```json
{
  "reactTestGenerator.model": "claude-sonnet-4-20250514",
  "reactTestGenerator.framework": "jest",
  "reactTestGenerator.testingLibrary": "react-testing-library",
  "reactTestGenerator.testLocation": "__tests__",
  "reactTestGenerator.filePattern": "{componentName}.test.tsx",
  "reactTestGenerator.includeAccessibilityTests": true,
  "reactTestGenerator.includeEdgeCases": true,
  "reactTestGenerator.mockStrategy": "auto"
}
```

## 📖 Usage

### Quick Start

1. **Open a React component file**
2. **Right-click anywhere in the editor**
3. **Select "Generate Tests for Component"**
4. **Wait for the AI to analyze and generate tests**
5. **Review the generated test file**

### Advanced Usage

#### Generate Tests with Custom Context

1. Open your component
2. Press `Ctrl+Shift+P` (or `Cmd+Shift+P`)
3. Type "Generate Tests with Custom Context"
4. Select the test scenarios you want to include:
   - User interactions
   - Async operations
   - Error scenarios
   - Accessibility tests
   - Edge cases
   - Custom requirements

#### Update Existing Tests

1. Open your component
2. Press `Ctrl+Shift+P`
3. Type "Update Existing Tests"
4. Choose how to update:
   - Regenerate all tests
   - Add missing tests
   - Improve existing tests

## 🎯 What Gets Generated

The extension generates comprehensive test files including:

### ✅ Rendering Tests
- Component renders correctly
- Props are handled properly
- Conditional rendering works

### ✅ Interaction Tests
- Button clicks
- Form inputs
- User events
- Keyboard navigation

### ✅ State Tests
- State updates correctly
- State affects UI properly
- Complex state interactions

### ✅ Async Tests
- API calls with proper mocking
- Loading states
- Error handling
- Data fetching

### ✅ Accessibility Tests
- ARIA labels
- Keyboard navigation
- Screen reader support
- Semantic HTML

### ✅ Edge Cases
- Empty states
- Error states
- Null/undefined values
- Boundary conditions

## 📁 Project Structure

```
my-react-project/
├── src/
│   ├── components/
│   │   ├── UserProfile.tsx          # Your component
│   │   └── __tests__/
│   │       └── UserProfile.test.tsx  # Generated tests
│   └── ...
└── package.json
```

## 🎨 Example

### Input Component (UserProfile.tsx)

```typescript
import React, { useState } from 'react';

interface UserProfileProps {
  name: string;
  email: string;
  onEdit?: () => void;
}

export const UserProfile: React.FC<UserProfileProps> = ({ 
  name, 
  email, 
  onEdit 
}) => {
  const [isEditing, setIsEditing] = useState(false);

  return (
    <div className="user-profile">
      <h2>{name}</h2>
      <p>{email}</p>
      {onEdit && (
        <button onClick={onEdit}>Edit Profile</button>
      )}
    </div>
  );
};
```

### Generated Test File

The extension automatically generates a comprehensive test file with:
- Proper imports
- Mock setup
- Organized test suites
- Render tests
- Interaction tests
- Accessibility tests
- Edge case tests

See `example-generated-test.tsx` for a complete example.

## 🔧 Troubleshooting

### Extension Not Working?

**Check API Key:**
```bash
Settings → React Test Generator → Api Key
```

**Check Console Logs:**
1. Help → Toggle Developer Tools
2. Go to Console tab
3. Look for error messages

### Tests Not Running?

**Ensure testing dependencies are installed:**
```bash
npm install --save-dev @testing-library/react @testing-library/jest-dom jest
```

**Check Jest configuration:**
```json
// package.json
{
  "scripts": {
    "test": "jest"
  }
}
```

### Generated Tests Have Issues?

1. **Provide more context**: Use "Generate Tests with Custom Context"
2. **Add existing test examples**: The extension learns from your project
3. **Adjust settings**: Change mock strategy or test location
4. **Regenerate**: Sometimes a second generation produces better results

## 🤝 Best Practices

### 1. Start with Existing Tests
If your project has tests, the extension learns from them and generates consistent tests.

### 2. Review Generated Tests
Always review generated tests before committing. AI is smart but not perfect!

### 3. Provide Context
For complex components, use the "with Context" option to specify requirements.

### 4. Keep Components Focused
Smaller, focused components generate better tests than large, complex ones.

### 5. Iterate
Use the "Update Tests" feature to improve tests over time.

## 🚀 Advanced Features

### Custom Test Templates

Create `.cursor/test-templates/` directory with custom templates:

```typescript
// .cursor/test-templates/custom.template.ts
export const customTemplate = `
import { render } from '@testing-library/react';
import { {{componentName}} } from './{{componentName}}';

describe('{{componentName}}', () => {
  // Custom template content
});
`;
```

### Team Collaboration

Share configuration across your team:

```json
// .cursor/test-generator.json
{
  "framework": "jest",
  "testingLibrary": "react-testing-library",
  "mockStrategy": "manual",
  "customPatterns": [
    "Always use data-testid for complex queries",
    "Mock all API calls using MSW",
    "Include performance tests for data tables"
  ]
}
```

## 📊 Metrics & Analytics

The extension tracks:
- Tests generated
- Component complexity analyzed
- Time saved
- Code coverage improvements

View metrics: `Settings → React Test Generator → View Metrics`

## 🔐 Security & Privacy

- API keys are stored securely in VS Code's secret storage
- Code is only sent to Anthropic's API (not stored elsewhere)
- No telemetry data is collected without consent
- All generated tests remain in your local environment

## 🆘 Support

- **Issues**: [GitHub Issues](https://github.com/yourusername/ai-react-test-generator/issues)
- **Discussions**: [GitHub Discussions](https://github.com/yourusername/ai-react-test-generator/discussions)
- **Email**: support@yourextension.com

## 📝 License

MIT License - see LICENSE file for details

## 🙏 Acknowledgments

- Built with [Anthropic Claude API](https://anthropic.com)
- Inspired by the React Testing Library community
- Thanks to all contributors

## 🗺️ Roadmap

- [ ] Support for Vue and Angular components
- [ ] Visual test preview
- [ ] Test coverage integration
- [ ] CI/CD integration
- [ ] Team analytics dashboard
- [ ] Custom AI model support
- [ ] Offline mode with local models

## 📚 Resources

- [React Testing Library Docs](https://testing-library.com/react)
- [Jest Documentation](https://jestjs.io/)
- [Anthropic Claude Docs](https://docs.anthropic.com/)
- [Extension Guide](./docs/guide.md)

---

**Made with ❤️ by the React Testing Community**

Star us on GitHub ⭐ | Share with your team 🚀 | Contribute 🤝
