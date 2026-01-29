import Anthropic from '@anthropic-ai/sdk';
import { ComponentAnalysis } from './analyzer';

export interface GenerateTestsParams {
    analysis: ComponentAnalysis;
    additionalContext: string;
    existingPatterns: string;
    config: any;
    apiKey: string;
}

export class TestGenerator {
    private anthropic: Anthropic | null = null;

    async generateTests(params: GenerateTestsParams): Promise<string> {
        const { analysis, additionalContext, existingPatterns, config, apiKey } = params;

        // Initialize Anthropic client
        this.anthropic = new Anthropic({ apiKey });

        // Build the prompt
        const prompt = this.buildPrompt(analysis, additionalContext, existingPatterns, config);

        try {
            // Call Claude API
            const response = await this.anthropic.messages.create({
                model: config.model || 'claude-sonnet-4-20250514',
                max_tokens: 4000,
                messages: [
                    {
                        role: 'user',
                        content: prompt
                    }
                ]
            });

            // Extract the generated test code
            const testCode = this.extractTestCode(response);
            return testCode;
        } catch (error: any) {
            throw new Error(`Failed to generate tests with AI: ${error.message}`);
        }
    }

    private buildPrompt(
        analysis: ComponentAnalysis,
        additionalContext: string,
        existingPatterns: string,
        config: any
    ): string {
        const framework = config.framework || 'jest';
        const testingLibrary = config.testingLibrary || 'react-testing-library';
        const includeA11y = config.includeAccessibilityTests !== false;
        const includeEdgeCases = config.includeEdgeCases !== false;

        return `You are an expert React testing engineer. Generate comprehensive unit tests for the following React component.

## Component Analysis

**Component Name:** ${analysis.name}
**Component Type:** ${analysis.type}
**Complexity:** ${analysis.complexity}

**Props:** ${this.formatProps(analysis.props)}
**State:** ${this.formatState(analysis.state)}
**Hooks:** ${this.formatHooks(analysis.hooks)}
**Methods:** ${this.formatMethods(analysis.methods)}
**Conditional Rendering:** ${analysis.conditionalRendering ? 'Yes' : 'No'}
**Async Operations:** ${analysis.asyncOperations ? 'Yes' : 'No'}
**Context Usage:** ${analysis.contextUsage.length > 0 ? analysis.contextUsage.join(', ') : 'None'}

${analysis.testingChallenges.length > 0 ? `
**Testing Challenges:**
${analysis.testingChallenges.map(c => `- ${c}`).join('\n')}
` : ''}

## Testing Requirements

**Framework:** ${framework}
**Testing Library:** ${testingLibrary}
**Include Accessibility Tests:** ${includeA11y ? 'Yes' : 'No'}
**Include Edge Cases:** ${includeEdgeCases ? 'Yes' : 'No'}

${existingPatterns ? `
## Project Testing Patterns
${existingPatterns}

Please follow these existing patterns in your generated tests.
` : ''}

${additionalContext ? `
## Additional Context
${additionalContext}
` : ''}

## Instructions

Generate a complete test file that:

1. **Imports**: Include all necessary imports (${testingLibrary}, component, mocks)
2. **Setup**: Add any necessary test setup (providers, mocks, utils)
3. **Test Structure**: Use describe blocks to organize tests logically
4. **Render Tests**: Test that the component renders correctly with default and various props
5. **Interaction Tests**: Test user interactions (clicks, inputs, etc.)
6. **State Tests**: Test state changes and updates
7. **Async Tests**: Test async operations with proper waitFor/act usage
8. **Edge Cases**: Test error states, empty states, loading states
9. **Accessibility**: ${includeA11y ? 'Include accessibility tests using appropriate queries' : 'Skip accessibility tests'}
10. **Mocking**: Properly mock external dependencies, API calls, and side effects

**Important Guidelines:**
- Use modern ${testingLibrary} best practices
- Prefer user-centric queries (getByRole, getByLabelText) over test IDs
- Use userEvent for interactions instead of fireEvent when possible
- Add descriptive test names that explain what's being tested
- Include comments for complex test setups
- Ensure tests are independent and can run in any order
- Mock sparingly - only mock what's necessary
- Test behavior, not implementation details

Generate ONLY the test code, no explanations. Format it as valid TypeScript/JavaScript ready to use.`;
    }

    private formatProps(props: any[]): string {
        if (props.length === 0) return 'None';
        return props.map(p => {
            const required = p.required ? 'required' : 'optional';
            const defaultVal = p.defaultValue ? ` (default: ${p.defaultValue})` : '';
            return `${p.name} (${required})${defaultVal}`;
        }).join(', ');
    }

    private formatState(state: any[]): string {
        if (state.length === 0) return 'None';
        return state.map(s => {
            const initial = s.initialValue ? ` = ${s.initialValue}` : '';
            return `${s.name}${initial} (setter: ${s.setter})`;
        }).join(', ');
    }

    private formatHooks(hooks: any[]): string {
        if (hooks.length === 0) return 'None';
        const hookCounts: { [key: string]: number } = {};
        hooks.forEach(h => {
            hookCounts[h.name] = (hookCounts[h.name] || 0) + 1;
        });
        return Object.entries(hookCounts)
            .map(([name, count]) => `${name} (${count}x)`)
            .join(', ');
    }

    private formatMethods(methods: any[]): string {
        if (methods.length === 0) return 'None';
        return methods.map(m => {
            const async = m.isAsync ? 'async ' : '';
            const params = m.params.length > 0 ? `(${m.params.join(', ')})` : '()';
            return `${async}${m.name}${params}`;
        }).join(', ');
    }

    private extractTestCode(response: any): string {
        // Extract text content from response
        const content = response.content[0];
        if (content.type !== 'text') {
            throw new Error('Unexpected response format');
        }

        let testCode = content.text;

        // Remove markdown code fences if present
        testCode = testCode.replace(/```(?:typescript|javascript|tsx|jsx)?\n?/g, '');
        testCode = testCode.replace(/```\n?$/g, '');

        // Ensure proper formatting
        testCode = testCode.trim();

        return testCode;
    }

    async improveTests(
        currentTests: string,
        feedback: string,
        analysis: ComponentAnalysis,
        config: any,
        apiKey: string
    ): Promise<string> {
        this.anthropic = new Anthropic({ apiKey });

        const prompt = `You are an expert React testing engineer. Improve the following test code based on the feedback provided.

## Current Test Code
\`\`\`typescript
${currentTests}
\`\`\`

## Component Information
- Name: ${analysis.name}
- Type: ${analysis.type}
- Complexity: ${analysis.complexity}

## Feedback
${feedback}

## Instructions
Update the test code to address the feedback while maintaining all existing good tests. Return ONLY the improved test code, no explanations.`;

        const response = await this.anthropic.messages.create({
            model: config.model || 'claude-sonnet-4-20250514',
            max_tokens: 4000,
            messages: [{ role: 'user', content: prompt }]
        });

        return this.extractTestCode(response);
    }

    async generateMockData(
        dataType: string,
        description: string,
        apiKey: string
    ): Promise<string> {
        this.anthropic = new Anthropic({ apiKey });

        const prompt = `Generate mock data for testing purposes.

**Data Type:** ${dataType}
**Description:** ${description}

Generate realistic mock data that can be used in React component tests. Return ONLY the mock data as valid JavaScript/TypeScript code.`;

        const response = await this.anthropic.messages.create({
            model: 'claude-sonnet-4-20250514',
            max_tokens: 1000,
            messages: [{ role: 'user', content: prompt }]
        });

        return this.extractTestCode(response);
    }
}
