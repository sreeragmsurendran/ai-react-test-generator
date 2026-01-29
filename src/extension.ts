import * as vscode from 'vscode';
import { ComponentAnalyzer } from './analyzer';
import { TestGenerator } from './generator';
import { ConfigManager } from './config';
import * as path from 'path';
import * as fs from 'fs/promises';

export function activate(context: vscode.ExtensionContext) {
    console.log('AI React Test Generator is now active!');

    const configManager = new ConfigManager();
    const analyzer = new ComponentAnalyzer();
    const generator = new TestGenerator();

    // Command: Generate Tests
    let generateTests = vscode.commands.registerCommand(
        'reactTestGenerator.generateTests',
        async () => {
            await generateTestsCommand(analyzer, generator, configManager, false);
        }
    );

    // Command: Generate Tests with Context
    let generateTestsWithContext = vscode.commands.registerCommand(
        'reactTestGenerator.generateTestsWithContext',
        async () => {
            await generateTestsCommand(analyzer, generator, configManager, true);
        }
    );

    // Command: Update Tests
    let updateTests = vscode.commands.registerCommand(
        'reactTestGenerator.updateTests',
        async () => {
            await updateTestsCommand(analyzer, generator, configManager);
        }
    );

    // Command: Configure
    let configure = vscode.commands.registerCommand(
        'reactTestGenerator.configure',
        async () => {
            await configureCommand();
        }
    );

    context.subscriptions.push(
        generateTests,
        generateTestsWithContext,
        updateTests,
        configure
    );
}

async function generateTestsCommand(
    analyzer: ComponentAnalyzer,
    generator: TestGenerator,
    configManager: ConfigManager,
    withContext: boolean
) {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        vscode.window.showErrorMessage('No active editor found');
        return;
    }

    const document = editor.document;
    const componentCode = document.getText();
    const componentPath = document.fileName;

    // Check if API key is configured
    const apiKey = configManager.getApiKey();
    if (!apiKey) {
        const action = await vscode.window.showErrorMessage(
            '🔑 Anthropic API key not configured. Get a free API key to start generating tests!',
            'Get API Key & Setup',
            'I Have a Key',
            'Learn More'
        );
        
        if (action === 'Get API Key & Setup') {
            // Open Anthropic console
            await vscode.env.openExternal(vscode.Uri.parse('https://console.anthropic.com/'));
            
            // Show setup instructions
            const setupAction = await vscode.window.showInformationMessage(
                'Step 1: Sign up at Anthropic\nStep 2: Navigate to API Keys\nStep 3: Create a new key\nStep 4: Copy the key and click "Enter API Key" below',
                'Enter API Key',
                'Show Setup Guide'
            );
            
            if (setupAction === 'Enter API Key') {
                await vscode.commands.executeCommand('reactTestGenerator.configure');
            } else if (setupAction === 'Show Setup Guide') {
                // Open documentation link
                await vscode.env.openExternal(
                    vscode.Uri.parse('https://docs.anthropic.com/claude/docs/getting-started')
                );
            }
        } else if (action === 'I Have a Key') {
            await vscode.commands.executeCommand('reactTestGenerator.configure');
        } else if (action === 'Learn More') {
            await vscode.env.openExternal(
                vscode.Uri.parse('https://docs.anthropic.com/claude/docs/getting-started')
            );
        }
        return;
    }

    try {
        // Show progress
        await vscode.window.withProgress(
            {
                location: vscode.ProgressLocation.Notification,
                title: 'Generating tests...',
                cancellable: true
            },
            async (progress, token) => {
                // Step 1: Analyze component
                progress.report({ increment: 20, message: 'Analyzing component...' });
                const analysis = await analyzer.analyzeComponent(componentCode, componentPath);

                // Step 2: Get additional context if requested
                let additionalContext = '';
                if (withContext) {
                    progress.report({ increment: 10, message: 'Gathering context...' });
                    additionalContext = await gatherAdditionalContext(analysis);
                }

                // Step 3: Get existing test patterns from project
                progress.report({ increment: 10, message: 'Learning from existing tests...' });
                const existingPatterns = await analyzer.extractExistingTestPatterns(
                    path.dirname(componentPath)
                );

                // Step 4: Generate tests
                progress.report({ increment: 30, message: 'Generating tests with AI...' });
                const testCode = await generator.generateTests({
                    analysis,
                    additionalContext,
                    existingPatterns,
                    config: configManager.getConfig(),
                    apiKey
                });

                if (token.isCancellationRequested) {
                    return;
                }

                // Step 5: Create test file
                progress.report({ increment: 20, message: 'Creating test file...' });
                const testFilePath = getTestFilePath(componentPath, configManager.getConfig());
                await createTestFile(testFilePath, testCode);

                // Step 6: Open test file
                progress.report({ increment: 10, message: 'Opening test file...' });
                const testDocument = await vscode.workspace.openTextDocument(testFilePath);
                await vscode.window.showTextDocument(testDocument, {
                    viewColumn: vscode.ViewColumn.Beside,
                    preview: false
                });

                vscode.window.showInformationMessage(
                    '✓ Tests generated successfully!'
                );
            }
        );
    } catch (error: any) {
        vscode.window.showErrorMessage(
            `Failed to generate tests: ${error.message}`
        );
        console.error('Test generation error:', error);
    }
}

async function gatherAdditionalContext(analysis: any): Promise<string> {
    const items = [
        'Test user interactions (clicks, inputs, etc.)',
        'Test async operations and loading states',
        'Test error scenarios',
        'Test accessibility',
        'Test edge cases',
        'Custom context...'
    ];

    const selected = await vscode.window.showQuickPick(items, {
        canPickMany: true,
        placeHolder: 'Select test scenarios to include'
    });

    if (!selected || selected.length === 0) {
        return '';
    }

    // If custom context selected, ask for input
    if (selected.includes('Custom context...')) {
        const customContext = await vscode.window.showInputBox({
            prompt: 'Enter custom context or requirements',
            placeHolder: 'e.g., Focus on form validation tests'
        });
        if (customContext) {
            return `${selected.filter(s => s !== 'Custom context...').join(', ')}\n\nCustom requirements: ${customContext}`;
        }
    }

    return selected.join(', ');
}

async function updateTestsCommand(
    analyzer: ComponentAnalyzer,
    generator: TestGenerator,
    configManager: ConfigManager
) {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        vscode.window.showErrorMessage('No active editor found');
        return;
    }

    const document = editor.document;
    const componentPath = document.fileName;
    const testFilePath = getTestFilePath(componentPath, configManager.getConfig());

    try {
        // Check if test file exists
        await fs.access(testFilePath);

        const action = await vscode.window.showWarningMessage(
            'Test file exists. How would you like to update it?',
            'Regenerate All',
            'Add Missing Tests',
            'Cancel'
        );

        if (action === 'Cancel' || !action) {
            return;
        }

        // Implementation for update logic
        vscode.window.showInformationMessage('Update feature coming soon!');
    } catch {
        vscode.window.showInformationMessage(
            'No existing test file found. Use "Generate Tests" instead.'
        );
    }
}

async function configureCommand() {
    const action = await vscode.window.showQuickPick([
        {
            label: '$(key) Set API Key',
            description: 'Configure your Anthropic API key',
            value: 'apiKey'
        },
        {
            label: '$(circuit-board) Choose Model',
            description: 'Select Claude model (Opus, Sonnet, or Haiku)',
            value: 'model'
        },
        {
            label: '$(beaker) Configure Test Framework',
            description: 'Choose Jest or Vitest',
            value: 'framework'
        },
        {
            label: '$(folder) Set Test Location',
            description: 'Configure where test files are created',
            value: 'location'
        },
        {
            label: '$(gear) Open All Settings',
            description: 'Open full settings panel',
            value: 'settings'
        },
        {
            label: '$(info) View API Usage',
            description: 'Check your Anthropic API usage',
            value: 'usage'
        }
    ], {
        placeHolder: 'Configure React Test Generator',
        matchOnDescription: true
    });

    if (!action) return;

    switch (action.value) {
        case 'apiKey':
            await configureApiKey();
            break;

        case 'model':
            await configureModel();
            break;

        case 'framework':
            await configureFramework();
            break;

        case 'location':
            await configureTestLocation();
            break;

        case 'settings':
            await vscode.commands.executeCommand(
                'workbench.action.openSettings',
                'reactTestGenerator'
            );
            break;

        case 'usage':
            await vscode.env.openExternal(
                vscode.Uri.parse('https://console.anthropic.com/settings/usage')
            );
            break;
    }
}

async function configureApiKey() {
    // Check if API key already exists
    const currentKey = vscode.workspace.getConfiguration('reactTestGenerator').get<string>('apiKey', '');
    const hasKey = currentKey && currentKey.length > 0;

    const prompt = hasKey 
        ? 'Update your Anthropic API key (leave blank to keep current)'
        : 'Enter your Anthropic API key (get one at console.anthropic.com)';

    const apiKey = await vscode.window.showInputBox({
        prompt,
        password: true,
        placeHolder: 'sk-ant-api03-...',
        validateInput: (value) => {
            if (!value && !hasKey) {
                return 'API key is required';
            }
            if (value && !value.startsWith('sk-ant-')) {
                return 'API key should start with "sk-ant-"';
            }
            return null;
        }
    });

    if (apiKey) {
        // Save to global settings (user-level, not workspace)
        await vscode.workspace.getConfiguration('reactTestGenerator')
            .update('apiKey', apiKey, vscode.ConfigurationTarget.Global);
        
        vscode.window.showInformationMessage(
            '✓ API key saved successfully!',
            'Test Connection'
        ).then(async (selection) => {
            if (selection === 'Test Connection') {
                await testApiConnection(apiKey);
            }
        });
    } else if (!hasKey) {
        const getKey = await vscode.window.showInformationMessage(
            'API key is required to use this extension',
            'Get API Key',
            'Cancel'
        );
        
        if (getKey === 'Get API Key') {
            await vscode.env.openExternal(
                vscode.Uri.parse('https://console.anthropic.com/settings/keys')
            );
        }
    }
}

async function testApiConnection(apiKey: string) {
    return vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title: 'Testing API connection...',
        cancellable: false
    }, async () => {
        try {
            const Anthropic = require('@anthropic-ai/sdk');
            const anthropic = new Anthropic({ apiKey });

            await anthropic.messages.create({
                model: 'claude-sonnet-4-20250514',
                max_tokens: 10,
                messages: [{ role: 'user', content: 'test' }]
            });

            vscode.window.showInformationMessage('✓ API connection successful!');
            return true;
        } catch (error: any) {
            vscode.window.showErrorMessage(
                `✗ API connection failed: ${error.message}`,
                'Reconfigure'
            ).then(async (selection) => {
                if (selection === 'Reconfigure') {
                    await configureApiKey();
                }
            });
            return false;
        }
    });
}

async function configureModel() {
    const models = [
        {
            label: '$(zap) Claude Sonnet 4',
            description: 'Balanced - Best for most use cases (Recommended)',
            detail: 'Fast and intelligent',
            value: 'claude-sonnet-4-20250514'
        },
        {
            label: '$(star) Claude Opus 4',
            description: 'Most powerful - For complex components',
            detail: 'Highest quality, slower',
            value: 'claude-opus-4-20250514'
        },
        {
            label: '$(rocket) Claude Haiku 4',
            description: 'Fastest - For simple components',
            detail: 'Quick and efficient',
            value: 'claude-haiku-4-20250514'
        }
    ];

    const selected = await vscode.window.showQuickPick(models, {
        placeHolder: 'Choose Claude model'
    });

    if (selected) {
        await vscode.workspace.getConfiguration('reactTestGenerator')
            .update('model', selected.value, vscode.ConfigurationTarget.Workspace);
        
        vscode.window.showInformationMessage(`✓ Model set to ${selected.label}`);
    }
}

async function configureFramework() {
    const frameworks = [
        {
            label: '$(beaker) Jest',
            description: 'Most popular React testing framework',
            value: 'jest'
        },
        {
            label: '$(zap) Vitest',
            description: 'Fast, modern testing framework',
            value: 'vitest'
        }
    ];

    const selected = await vscode.window.showQuickPick(frameworks, {
        placeHolder: 'Choose testing framework'
    });

    if (selected) {
        await vscode.workspace.getConfiguration('reactTestGenerator')
            .update('framework', selected.value, vscode.ConfigurationTarget.Workspace);
        
        vscode.window.showInformationMessage(`✓ Framework set to ${selected.label}`);
    }
}

async function configureTestLocation() {
    const location = await vscode.window.showInputBox({
        prompt: 'Enter test directory name (relative to component)',
        value: '__tests__',
        placeHolder: '__tests__ or tests or .',
        validateInput: (value) => {
            if (!value) return 'Test location cannot be empty';
            if (value.includes('..')) return 'Invalid path';
            return null;
        }
    });

    if (location) {
        await vscode.workspace.getConfiguration('reactTestGenerator')
            .update('testLocation', location, vscode.ConfigurationTarget.Workspace);
        
        vscode.window.showInformationMessage(`✓ Tests will be created in: ${location}/`);
    }
}

function getTestFilePath(componentPath: string, config: any): string {
    const dir = path.dirname(componentPath);
    const ext = path.extname(componentPath);
    const baseName = path.basename(componentPath, ext);
    
    const testDir = path.join(dir, config.testLocation || '__tests__');
    const pattern = config.filePattern || '{componentName}.test.tsx';
    const testFileName = pattern.replace('{componentName}', baseName);
    
    return path.join(testDir, testFileName);
}

async function createTestFile(filePath: string, content: string): Promise<void> {
    const dir = path.dirname(filePath);
    
    // Create directory if it doesn't exist
    await fs.mkdir(dir, { recursive: true });
    
    // Write test file
    await fs.writeFile(filePath, content, 'utf8');
}

export function deactivate() {}