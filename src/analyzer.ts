import * as parser from '@babel/parser';
import traverseModule from '@babel/traverse';
import * as t from '@babel/types';
import * as fs from 'fs/promises';
import * as path from 'path';

// Handle default export from @babel/traverse
const traverse = (traverseModule as any).default || traverseModule;

export interface ComponentAnalysis {
    name: string;
    type: 'functional' | 'class';
    props: PropInfo[];
    state: StateInfo[];
    hooks: HookInfo[];
    methods: MethodInfo[];
    eventHandlers: EventHandlerInfo[];
    conditionalRendering: boolean;
    asyncOperations: boolean;
    contextUsage: string[];
    imports: ImportInfo[];
    exports: ExportInfo;
    complexity: 'simple' | 'moderate' | 'complex';
    testingChallenges: string[];
}

interface PropInfo {
    name: string;
    type?: string;
    required: boolean;
    defaultValue?: string;
}

interface StateInfo {
    name: string;
    initialValue?: string;
    setter?: string;
}

interface HookInfo {
    name: string;
    type: string;
    dependencies?: string[];
}

interface MethodInfo {
    name: string;
    params: string[];
    isAsync: boolean;
}

interface EventHandlerInfo {
    name: string;
    eventType: string;
}

interface ImportInfo {
    source: string;
    imports: string[];
}

interface ExportInfo {
    type: 'default' | 'named';
    name?: string;
}

export class ComponentAnalyzer {
    async analyzeComponent(code: string, filePath: string): Promise<ComponentAnalysis> {
        // Validate input
        if (!code || code.trim().length === 0) {
            throw new Error('Component file is empty. Please make sure the file contains code.');
        }

        // Check if file looks like a React component
        if (!code.includes('React') && !code.includes('react')) {
            throw new Error('File does not appear to be a React component. Make sure React is imported.');
        }

        if (!code.includes('return') && !code.includes('=>')) {
            throw new Error('Could not find a component. Make sure your file exports a React component.');
        }

        try {
            const ast = this.parseCode(code);
            const analysis = this.extractComponentInfo(ast, code);
            
            // Validate that we found a component
            if (!analysis.name || analysis.name === '') {
                throw new Error(
                    'Could not detect component name. Make sure your component:\n' +
                    '1. Is exported (export const MyComponent or export default MyComponent)\n' +
                    '2. Returns JSX (e.g., return <div>...</div>)\n' +
                    '3. Has proper React syntax'
                );
            }
            
            analysis.testingChallenges = this.identifyTestingChallenges(analysis);
            return analysis;
        } catch (error: any) {
            // Provide helpful error messages for common parsing errors
            if (error.message.includes('Unexpected token')) {
                throw new Error(
                    `Syntax error in component: ${error.message}\n\n` +
                    'Please check for:\n' +
                    '- Missing semicolons or brackets\n' +
                    '- Invalid JSX syntax\n' +
                    '- TypeScript syntax errors'
                );
            } else if (error.message.includes('Could not detect component')) {
                throw error; // Re-throw our custom error
            } else {
                throw new Error(
                    `Failed to analyze component: ${error.message}\n\n` +
                    'Troubleshooting tips:\n' +
                    '1. Make sure the file is a valid React component\n' +
                    '2. Check for syntax errors\n' +
                    '3. Try with a simpler component first\n' +
                    '4. See TROUBLESHOOTING.md for more help'
                );
            }
        }
    }

    private parseCode(code: string): any {
        return parser.parse(code, {
            sourceType: 'module',
            plugins: [
                'jsx',
                'typescript',
                'decorators-legacy',
                'classProperties',
                'objectRestSpread',
                'optionalChaining',
                'nullishCoalescingOperator'
            ]
        });
    }

    private extractComponentInfo(ast: any, code: string): ComponentAnalysis {
        const analysis: ComponentAnalysis = {
            name: '',
            type: 'functional',
            props: [],
            state: [],
            hooks: [],
            methods: [],
            eventHandlers: [],
            conditionalRendering: false,
            asyncOperations: false,
            contextUsage: [],
            imports: [],
            exports: { type: 'default' },
            complexity: 'simple',
            testingChallenges: []
        };

        // Create bound helper functions
        const isFunctionalComponent = (node: any) => this.isFunctionalComponent(node);
        const isReactComponent = (node: any) => this.isReactComponent(node);
        const extractPropsFromFunction = (node: any, analysis: ComponentAnalysis) => 
            this.extractPropsFromFunction(node, analysis);
        const extractClassComponentInfo = (node: any, analysis: ComponentAnalysis) => 
            this.extractClassComponentInfo(node, analysis);
        const extractHookInfo = (node: any, analysis: ComponentAnalysis) => 
            this.extractHookInfo(node, analysis);
        const isInRenderContext = (path: any) => this.isInRenderContext(path);

        traverse(ast, {
            ImportDeclaration(path: any) {
                const source = path.node.source.value;
                const imports = path.node.specifiers.map((spec: any) => {
                    if (t.isImportDefaultSpecifier(spec)) {
                        return spec.local.name;
                    }
                    if (t.isImportSpecifier(spec)) {
                        // Fix: Handle both Identifier and StringLiteral
                        const imported = spec.imported;
                        return t.isIdentifier(imported) ? imported.name : imported.value;
                    }
                    return '';
                }).filter(Boolean);
                
                analysis.imports.push({ source, imports });
            },

            FunctionDeclaration(path: any) {
                if (isFunctionalComponent(path.node)) {
                    analysis.name = path.node.id?.name || 'UnnamedComponent';
                    analysis.type = 'functional';
                    extractPropsFromFunction(path.node, analysis);
                }
            },

            ArrowFunctionExpression(path: any) {
                const parent = path.parent;
                if (t.isVariableDeclarator(parent) && isFunctionalComponent(path.node)) {
                    // Fix: Check if parent.id is Identifier before accessing name
                    if (t.isIdentifier(parent.id)) {
                        analysis.name = parent.id.name;
                    }
                    analysis.type = 'functional';
                    extractPropsFromFunction(path.node, analysis);
                }
            },

            ClassDeclaration(path: any) {
                if (isReactComponent(path.node)) {
                    analysis.name = path.node.id?.name || 'UnnamedComponent';
                    analysis.type = 'class';
                    extractClassComponentInfo(path.node, analysis);
                }
            },

            CallExpression(path: any) {
                const callee = path.node.callee;
                if (t.isIdentifier(callee) && callee.name.startsWith('use')) {
                    extractHookInfo(path.node, analysis);
                }
            },

            ConditionalExpression(path: any) {
                if (isInRenderContext(path)) {
                    analysis.conditionalRendering = true;
                }
            },

            LogicalExpression(path: any) {
                if (isInRenderContext(path) && path.node.operator === '&&') {
                    analysis.conditionalRendering = true;
                }
            },

            AwaitExpression() {
                analysis.asyncOperations = true;
            }
        });

        // Calculate complexity
        analysis.complexity = this.calculateComplexity(analysis);

        return analysis;
    }

    private isFunctionalComponent(node: any): boolean {
        // Check if function returns JSX
        let returnsJSX = false;
        
        if (node.body) {
            if (t.isBlockStatement(node.body)) {
                // Use a simple visitor pattern without traverse
                const checkForJSX = (nodeToCheck: any): void => {
                    if (t.isReturnStatement(nodeToCheck)) {
                        if (nodeToCheck.argument && t.isJSXElement(nodeToCheck.argument)) {
                            returnsJSX = true;
                        }
                    }
                    
                    // Recursively check child nodes
                    if (nodeToCheck.body && Array.isArray(nodeToCheck.body)) {
                        for (const child of nodeToCheck.body) {
                            checkForJSX(child);
                        }
                    }
                };
                
                checkForJSX(node.body);
            } else if (t.isJSXElement(node.body)) {
                returnsJSX = true;
            }
        }
        
        return returnsJSX;
    }

    private isReactComponent(node: any): boolean {
        if (!node.superClass) return false;
        
        if (t.isIdentifier(node.superClass)) {
            return node.superClass.name === 'Component' || node.superClass.name === 'PureComponent';
        }
        
        if (t.isMemberExpression(node.superClass)) {
            return (node.superClass.property as any).name === 'Component' || 
                   (node.superClass.property as any).name === 'PureComponent';
        }
        
        return false;
    }

    private extractPropsFromFunction(node: any, analysis: ComponentAnalysis): void {
        const params = node.params;
        if (params.length > 0) {
            const propsParam = params[0];
            
            if (t.isObjectPattern(propsParam)) {
                propsParam.properties.forEach((prop: any) => {
                    if (t.isObjectProperty(prop) && t.isIdentifier(prop.key)) {
                        const propValue = prop.value as any;
                        
                        // Fix: Check for AssignmentPattern type for default values
                        let required = true;
                        let defaultValue: string | undefined = undefined;
                        
                        if (t.isAssignmentPattern(propValue)) {
                            required = false;
                            defaultValue = this.extractValue(propValue.right);
                        }
                        
                        analysis.props.push({
                            name: prop.key.name,
                            required: required,
                            defaultValue: defaultValue
                        });
                    }
                });
            } else if (t.isIdentifier(propsParam)) {
                // Props destructured later or used as object
                analysis.props.push({
                    name: propsParam.name,
                    required: true
                });
            }
        }
    }

    private extractClassComponentInfo(node: any, analysis: ComponentAnalysis): void {
        node.body.body.forEach((member: any) => {
            if (t.isClassMethod(member)) {
                const methodName = (member.key as any).name;
                
                if (methodName && !methodName.startsWith('render')) {
                    analysis.methods.push({
                        name: methodName,
                        params: member.params.map((p: any) => p.name || ''),
                        isAsync: member.async
                    });
                }
            }
        });
    }

    private extractHookInfo(node: any, analysis: ComponentAnalysis): void {
        const hookName = (node.callee as any).name;
        
        if (hookName === 'useState') {
            const parent = node;
            if (t.isVariableDeclarator(parent)) {
                const id = parent.id;
                if (t.isArrayPattern(id) && id.elements.length >= 2) {
                    const stateName = (id.elements[0] as any)?.name;
                    const setter = (id.elements[1] as any)?.name;
                    
                    analysis.state.push({
                        name: stateName || '',
                        setter: setter || '',
                        initialValue: node.arguments[0] ? this.extractValue(node.arguments[0]) : undefined
                    });
                }
            }
        }
        
        analysis.hooks.push({
            name: hookName,
            type: hookName,
            dependencies: this.extractDependencies(node)
        });

        // Check for context usage
        if (hookName === 'useContext') {
            const contextArg = node.arguments[0];
            if (t.isIdentifier(contextArg)) {
                analysis.contextUsage.push(contextArg.name);
            }
        }
    }

    private extractDependencies(node: any): string[] | undefined {
        if (node.arguments.length >= 2) {
            const depsArg = node.arguments[node.arguments.length - 1];
            if (t.isArrayExpression(depsArg)) {
                return depsArg.elements
                    .filter((el: any) => t.isIdentifier(el))
                    .map((el: any) => el.name);
            }
        }
        return undefined;
    }

    private extractValue(node: any): string {
        if (t.isStringLiteral(node)) return `"${node.value}"`;
        if (t.isNumericLiteral(node)) return String(node.value);
        if (t.isBooleanLiteral(node)) return String(node.value);
        if (t.isNullLiteral(node)) return 'null';
        if (t.isObjectExpression(node)) return '{}';
        if (t.isArrayExpression(node)) return '[]';
        return 'undefined';
    }

    private isInRenderContext(path: any): boolean {
        let isInRender = false;
        let current = path;
        
        while (current.parent) {
            if (t.isJSXElement(current.node) || t.isJSXFragment(current.node)) {
                isInRender = true;
                break;
            }
            current = current.parentPath;
        }
        
        return isInRender;
    }

    private calculateComplexity(analysis: ComponentAnalysis): 'simple' | 'moderate' | 'complex' {
        let score = 0;
        
        score += analysis.props.length;
        score += analysis.state.length * 2;
        score += analysis.hooks.length;
        score += analysis.methods.length * 2;
        score += analysis.conditionalRendering ? 2 : 0;
        score += analysis.asyncOperations ? 3 : 0;
        score += analysis.contextUsage.length * 2;
        
        if (score <= 5) return 'simple';
        if (score <= 15) return 'moderate';
        return 'complex';
    }

    private identifyTestingChallenges(analysis: ComponentAnalysis): string[] {
        const challenges: string[] = [];
        
        if (analysis.asyncOperations) {
            challenges.push('Async operations require careful handling with waitFor/act');
        }
        
        if (analysis.contextUsage.length > 0) {
            challenges.push('Context usage requires provider setup in tests');
        }
        
        if (analysis.state.length > 3) {
            challenges.push('Multiple state variables require thorough state testing');
        }
        
        if (analysis.conditionalRendering) {
            challenges.push('Conditional rendering requires testing all branches');
        }
        
        const hasEffects = analysis.hooks.some(h => h.name === 'useEffect');
        if (hasEffects) {
            challenges.push('Side effects need proper mocking and cleanup');
        }
        
        return challenges;
    }

    async extractExistingTestPatterns(projectDir: string): Promise<string> {
        try {
            // Find test files in the project
            const testFiles = await this.findTestFiles(projectDir);
            
            if (testFiles.length === 0) {
                return '';
            }

            // Read and analyze a few test files to extract patterns
            const patterns: string[] = [];
            const filesToAnalyze = testFiles.slice(0, 3); // Analyze max 3 files
            
            for (const file of filesToAnalyze) {
                const content = await fs.readFile(file, 'utf8');
                patterns.push(this.extractPatterns(content));
            }
            
            return patterns.filter(Boolean).join('\n\n');
        } catch (error) {
            return '';
        }
    }

    private async findTestFiles(dir: string, depth: number = 0): Promise<string[]> {
        if (depth > 3) return []; // Limit search depth
        
        const files: string[] = [];
        
        try {
            const entries = await fs.readdir(dir, { withFileTypes: true });
            
            for (const entry of entries) {
                const fullPath = path.join(dir, entry.name);
                
                if (entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'node_modules') {
                    const subFiles = await this.findTestFiles(fullPath, depth + 1);
                    files.push(...subFiles);
                } else if (entry.isFile() && this.isTestFile(entry.name)) {
                    files.push(fullPath);
                }
            }
        } catch (error) {
            // Ignore errors (permission issues, etc.)
        }
        
        return files;
    }

    private isTestFile(filename: string): boolean {
        return /\.(test|spec)\.(ts|tsx|js|jsx)$/.test(filename);
    }

    private extractPatterns(content: string): string {
        const patterns: string[] = [];
        
        // Extract describe/test structure
        if (content.includes('describe(')) {
            patterns.push('Uses describe blocks for grouping tests');
        }
        
        // Check for setup patterns
        if (content.includes('beforeEach')) {
            patterns.push('Uses beforeEach for test setup');
        }
        
        // Check for common assertions
        if (content.includes('toBeInTheDocument')) {
            patterns.push('Uses React Testing Library assertions');
        }
        
        // Check for user event
        if (content.includes('userEvent')) {
            patterns.push('Uses @testing-library/user-event for interactions');
        }
        
        // Check for mocking patterns
        if (content.includes('jest.mock')) {
            patterns.push('Uses jest.mock for module mocking');
        }
        
        return patterns.length > 0 ? `Existing test patterns:\n- ${patterns.join('\n- ')}` : '';
    }
}