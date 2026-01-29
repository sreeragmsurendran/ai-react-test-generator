import * as vscode from 'vscode';

export interface TestGeneratorConfig {
    apiKey: string;
    model: string;
    framework: 'jest' | 'vitest';
    testingLibrary: 'react-testing-library' | 'enzyme';
    testLocation: string;
    filePattern: string;
    includeAccessibilityTests: boolean;
    includeEdgeCases: boolean;
    mockStrategy: 'auto' | 'manual' | 'minimal';
}

export class ConfigManager {
    private config: TestGeneratorConfig;

    constructor() {
        this.config = this.loadConfig();
    }

    private loadConfig(): TestGeneratorConfig {
        const vscodeConfig = vscode.workspace.getConfiguration('reactTestGenerator');

        return {
            apiKey: vscodeConfig.get('apiKey', ''),
            model: vscodeConfig.get('model', 'claude-sonnet-4-20250514'),
            framework: vscodeConfig.get('framework', 'jest'),
            testingLibrary: vscodeConfig.get('testingLibrary', 'react-testing-library'),
            testLocation: vscodeConfig.get('testLocation', '__tests__'),
            filePattern: vscodeConfig.get('filePattern', '{componentName}.test.tsx'),
            includeAccessibilityTests: vscodeConfig.get('includeAccessibilityTests', true),
            includeEdgeCases: vscodeConfig.get('includeEdgeCases', true),
            mockStrategy: vscodeConfig.get('mockStrategy', 'auto')
        };
    }

    getConfig(): TestGeneratorConfig {
        // Reload to get latest values
        this.config = this.loadConfig();
        return this.config;
    }

    getApiKey(): string {
        return this.getConfig().apiKey;
    }

    async setApiKey(apiKey: string): Promise<void> {
        await vscode.workspace.getConfiguration('reactTestGenerator')
            .update('apiKey', apiKey, vscode.ConfigurationTarget.Global);
        this.config.apiKey = apiKey;
    }

    async updateConfig(updates: Partial<TestGeneratorConfig>): Promise<void> {
        const config = vscode.workspace.getConfiguration('reactTestGenerator');
        
        for (const [key, value] of Object.entries(updates)) {
            if (key !== 'apiKey') { // Don't update API key through this method
                await config.update(key, value, vscode.ConfigurationTarget.Workspace);
            }
        }
        
        this.config = this.loadConfig();
    }

    validateConfig(): { valid: boolean; errors: string[] } {
        const errors: string[] = [];

        if (!this.config.apiKey || this.config.apiKey.trim() === '') {
            errors.push('API key is not configured');
        }

        if (!['jest', 'vitest'].includes(this.config.framework)) {
            errors.push('Invalid testing framework');
        }

        if (!['react-testing-library', 'enzyme'].includes(this.config.testingLibrary)) {
            errors.push('Invalid testing library');
        }

        return {
            valid: errors.length === 0,
            errors
        };
    }
}
