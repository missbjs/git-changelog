#!/usr/bin/env node
import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { Command } from 'commander';
import chalk from 'chalk';
class StepTimer {
    constructor(stepName, verbose = false) {
        this.stepName = stepName;
        this.startTime = Date.now();
        this.verbose = verbose;
        if (this.verbose) {
            console.log(chalk.blue(`\n[START] ${this.stepName}`));
        }
    }
    end() {
        const duration = Date.now() - this.startTime;
        if (this.verbose) {
            console.log(chalk.green(`[END] ${this.stepName} - Duration: ${duration}ms`));
        }
    }
    static async time(stepName, fn, verbose = false) {
        const timer = new StepTimer(stepName, verbose);
        try {
            const result = await fn();
            timer.end();
            return result;
        }
        catch (error) {
            timer.end();
            throw error;
        }
    }
    static timeSync(stepName, fn, verbose = false) {
        const timer = new StepTimer(stepName, verbose);
        try {
            const result = fn();
            timer.end();
            return result;
        }
        catch (error) {
            timer.end();
            throw error;
        }
    }
}
function runCommand(command, options, verbose = false) {
    return StepTimer.timeSync(`Executing command: ${command}`, () => {
        try {
            const execOptions = {
                encoding: 'utf-8',
                maxBuffer: options?.maxBuffer || 1024 * 1024 * 10
            };
            const result = execSync(command, execOptions);
            return result.trim();
        }
        catch (error) {
            if (options && options.ignoreErrors) {
                return error.stdout ? error.stdout.trim() : '';
            }
            if (!options || !options.suppressErrorOutput) {
                console.error(chalk.red(`Error executing command: ${command}`));
                if (error.stderr) {
                    console.error(chalk.red(`Error details: ${error.stderr}`));
                }
            }
            return '';
        }
    }, verbose);
}
function getCommitHashes(filePath, verbose = false) {
    return StepTimer.timeSync('Retrieving commit hashes', () => {
        if (filePath) {
            const followFlag = '--follow';
            const commitHashes = runCommand(`git log --pretty=format:"%H" ${followFlag} -- "${filePath}"`, undefined, verbose)
                .split('\n')
                .filter(hash => hash.length > 0);
            return commitHashes;
        }
        else {
            const commitHashes = runCommand(`git log --pretty=format:"%H"`, undefined, verbose)
                .split('\n')
                .filter(hash => hash.length > 0);
            return commitHashes;
        }
    }, verbose);
}
function getDiffBetweenCommits(olderCommit, newerCommit, filePath, verbose = false) {
    return StepTimer.timeSync(`Getting diff between ${olderCommit.substring(0, 7)} and ${newerCommit.substring(0, 7)}`, () => {
        try {
            if (filePath) {
                return runCommand(`git diff ${olderCommit} ${newerCommit} -- "${filePath}"`, { suppressErrorOutput: true, maxBuffer: 1024 * 1024 * 50 }, verbose);
            }
            else {
                return runCommand(`git diff ${olderCommit} ${newerCommit}`, { suppressErrorOutput: true, maxBuffer: 1024 * 1024 * 100 }, verbose);
            }
        }
        catch (error) {
            console.error(chalk.red(`Error getting diff between ${olderCommit} and ${newerCommit}`));
            return '';
        }
    }, verbose);
}
async function generateAIChangelogForCommits(olderCommit, newerCommit, filePath, provider, model, outputFile, verbose = false) {
    await StepTimer.time(`Generating AI changelog for commits ${olderCommit.substring(0, 7)} and ${newerCommit.substring(0, 7)}`, async () => {
        try {
            if (filePath) {
                console.log(chalk.blue(`Generating AI-powered changelog for file: ${chalk.green(filePath)}`));
                console.log(chalk.blue(`Commits: ${chalk.green(olderCommit.substring(0, 7))} and ${chalk.green(newerCommit.substring(0, 7))}`));
            }
            else {
                try {
                    const repoUrl = runCommand('git remote get-url origin', { ignoreErrors: true }, false).trim();
                    if (repoUrl) {
                        console.log(chalk.blue(`Generating AI-powered changelog for repository: ${chalk.hex('#FF69B4')(repoUrl)}`));
                    }
                    else {
                        console.log(chalk.blue(`Generating AI-powered changelog for repository`));
                    }
                    console.log(chalk.blue(`Commits: ${chalk.green(olderCommit.substring(0, 7))} and ${chalk.green(newerCommit.substring(0, 7))}`));
                }
                catch (e) {
                    console.log(chalk.blue(`Generating AI-powered changelog for repository`));
                    console.log(chalk.blue(`Commits: ${chalk.green(olderCommit.substring(0, 7))} and ${chalk.green(newerCommit.substring(0, 7))}`));
                }
            }
            const diff = getDiffBetweenCommits(olderCommit, newerCommit, filePath, verbose);
            const target = filePath ? `file "${filePath}"` : 'repository';
            const aiPrompt = `You are a senior software engineer tasked with documenting the revision history for the ${target}. Analyze the following git diff between two consecutive commits and provide a concise changelog in markdown format.

Instructions:
1. Identify what changed between these commits
2. Document new features, bug fixes, refactorings, or other significant changes
3. Group changes by type if applicable
4. Format your response as a well-structured changelog with proper headings and lists
5. Focus on explaining WHAT changed rather than HOW it changed
6. Be concise but thorough

Here is the git diff for analysis:

${diff}`;
            const tempPath = path.join(process.cwd(), `git_diff_${Date.now()}.txt`);
            fs.writeFileSync(tempPath, aiPrompt);
            if (verbose) {
                console.log(chalk.blue(`Diff file generated at: ${tempPath}`));
            }
            try {
                const command = model ? `${provider} --model ${model} ${provider === 'gemini' ? '-p' : '--prompt'} "@${tempPath}"` : `${provider} ${provider === 'gemini' ? '-p' : '--prompt'} "@${tempPath}"`;
                const changelogContent = runCommand(command, { ignoreErrors: true }, verbose).trim();
                try {
                    fs.unlinkSync(tempPath);
                }
                catch (error) {
                }
                if (outputFile) {
                    if (changelogContent && changelogContent.length > 10) {
                        fs.writeFileSync(outputFile, changelogContent);
                        console.log(chalk.green(`AI-powered changelog successfully generated and saved to ${chalk.blue(outputFile)}`));
                    }
                    else {
                        console.log(chalk.yellow('AI response was too brief. Saving raw diff instead.'));
                        fs.writeFileSync(outputFile, `# Changelog for ${filePath || 'repository'}

## Changes between ${olderCommit.substring(0, 7)} and ${newerCommit.substring(0, 7)}

${diff}`);
                        console.log(chalk.green(`Raw diff saved to ${chalk.blue(outputFile)}`));
                    }
                }
                else {
                    if (changelogContent && changelogContent.length > 10) {
                        console.log(changelogContent);
                    }
                    else {
                        console.log(`# Changelog for ${filePath || 'repository'}

## Changes between ${olderCommit.substring(0, 7)} and ${newerCommit.substring(0, 7)}

${diff}`);
                    }
                }
            }
            catch (error) {
                try {
                    fs.unlinkSync(tempPath);
                }
                catch (cleanupError) {
                }
                console.error(chalk.red(`Failed to generate AI-powered changelog with ${chalk.bold(provider)}${model ? ` using model ${chalk.bold(model)}` : ''}.`));
                const rawContent = `# Changelog for ${filePath || 'repository'}

## Changes between ${olderCommit.substring(0, 7)} and ${newerCommit.substring(0, 7)}

${diff}`;
                if (outputFile) {
                    console.error(chalk.red('Saving raw diff instead.'));
                    fs.writeFileSync(outputFile, rawContent);
                    console.log(chalk.green(`Raw diff saved to ${chalk.blue(outputFile)}`));
                }
                else {
                    console.log(rawContent);
                }
            }
        }
        catch (error) {
            console.error(chalk.red('Error:'), chalk.red(error.message));
            throw error;
        }
    }, verbose);
}
async function generateAIChangelog(filePath, provider = 'gemini', model, outputFile, verbose = false) {
    await StepTimer.time(`Generating AI changelog for ${filePath ? `file: ${filePath}` : 'entire repository'}`, async () => {
        try {
            if (filePath) {
                console.log(chalk.blue(`Generating AI-powered changelog for file: ${chalk.green(filePath)}`));
            }
            else {
                try {
                    const repoUrl = runCommand('git remote get-url origin', { ignoreErrors: true }, false).trim();
                    if (repoUrl) {
                        console.log(chalk.blue(`Generating AI-powered changelog for repository: ${chalk.hex('#FF69B4')(repoUrl)}`));
                    }
                    else {
                        console.log(chalk.blue(`Generating AI-powered changelog for repository`));
                    }
                }
                catch (e) {
                    console.log(chalk.blue(`Generating AI-powered changelog for repository`));
                }
            }
            const commitHashes = getCommitHashes(filePath, verbose);
            if (commitHashes.length === 0) {
                console.log(chalk.yellow('No commits found.'));
                return;
            }
            console.log(chalk.blue(`Found ${chalk.green(commitHashes.length.toString())} commits`));
            let allDiffs = '';
            for (let i = 1; i < commitHashes.length; i++) {
                const newerCommit = commitHashes[i - 1];
                const olderCommit = commitHashes[i];
                if (!olderCommit || !newerCommit) {
                    continue;
                }
                const diff = getDiffBetweenCommits(olderCommit, newerCommit, filePath, verbose);
                allDiffs += `

# Diff between ${olderCommit.substring(0, 7)} and ${newerCommit.substring(0, 7)}

`;
                allDiffs += diff;
            }
            if (allDiffs.trim()) {
                if (model) {
                    console.log(chalk.blue(`Generating comprehensive changelog with AI using ${chalk.green(provider)} and model ${chalk.green(model)}...`));
                }
                else {
                    console.log(chalk.blue(`Generating comprehensive changelog with AI using ${chalk.green(provider)}...`));
                }
                const target = filePath ? `file "${filePath}"` : 'entire repository';
                const aiPrompt = `You are a senior software engineer tasked with documenting the complete revision history for the ${target}. Analyze the complete git commit history and provide a comprehensive changelog in markdown format.

Instructions:
1. Understand the overall purpose and evolution from the provided git history
2. Identify key features that were added over time
3. Note any major changes or refactoring that occurred
4. Group changes by version or theme
5. Document breaking changes, new features, bug fixes, and performance improvements
6. Format your response as a well-structured changelog with proper headings and lists
7. Focus on explaining WHAT changed rather than HOW it changed
8. Be concise but thorough

Here is the complete git commit history for analysis:

${allDiffs}`;
                const tempPath = path.join(process.cwd(), `git_diff_combined_${Date.now()}.txt`);
                fs.writeFileSync(tempPath, aiPrompt);
                if (verbose) {
                    console.log(chalk.blue(`Combined diff file generated at: ${tempPath}`));
                }
                try {
                    const command = model ? `${provider} --model ${model} ${provider === 'gemini' ? '-p' : '--prompt'} "@${tempPath}"` : `${provider} ${provider === 'gemini' ? '-p' : '--prompt'} "@${tempPath}"`;
                    const changelogContent = runCommand(command, { ignoreErrors: true }, verbose).trim();
                    try {
                        fs.unlinkSync(tempPath);
                    }
                    catch (error) {
                    }
                    if (outputFile) {
                        if (changelogContent && changelogContent.length > 20) {
                            fs.writeFileSync(outputFile, changelogContent);
                            console.log(chalk.green(`Changelog successfully generated and saved to ${chalk.blue(outputFile)}`));
                        }
                        else {
                            console.log(chalk.yellow('AI response was too brief. Saving raw diffs instead.'));
                            fs.writeFileSync(outputFile, `# Changelog for ${filePath || 'repository'}
${allDiffs}`);
                            console.log(chalk.green(`Raw changelog saved to ${chalk.blue(outputFile)}`));
                        }
                    }
                    else {
                        if (changelogContent && changelogContent.length > 20) {
                            console.log(changelogContent);
                        }
                        else {
                            console.log(`# Changelog for ${filePath || 'repository'}
${allDiffs}`);
                        }
                    }
                }
                catch (error) {
                    try {
                        fs.unlinkSync(tempPath);
                    }
                    catch (cleanupError) {
                    }
                    console.error(chalk.red(`Failed to generate AI-powered changelog with ${chalk.bold(provider)}${model ? ` using model ${chalk.bold(model)}` : ''}.`));
                    const rawContent = `# Changelog for ${filePath || 'repository'}
${allDiffs}`;
                    if (outputFile) {
                        console.error(chalk.red('Saving raw diffs instead.'));
                        fs.writeFileSync(outputFile, rawContent);
                        console.log(chalk.green(`Raw changelog saved to ${chalk.blue(outputFile)}`));
                    }
                    else {
                        console.log(rawContent);
                    }
                }
            }
            else {
                const noChangesContent = `# Changelog for ${filePath || 'repository'}

No changes found.`;
                if (outputFile) {
                    console.log(chalk.yellow('No changes to document.'));
                    fs.writeFileSync(outputFile, noChangesContent);
                }
                else {
                    console.log(noChangesContent);
                }
            }
            console.log(chalk.green('Changelog generation completed.'));
        }
        catch (error) {
            console.error(chalk.red('Error:'), chalk.red(error.message));
            throw error;
        }
    }, verbose);
}
export async function changelog(options) {
    const filePath = options.file;
    const outputFile = options.output || undefined;
    const provider = options.provider || 'gemini';
    const model = options.model || (provider === 'gemini' ? 'gemini-2.5-flash' : '');
    const verbose = options.verbose || false;
    const commitHashes = getCommitHashes(filePath, verbose);
    if (options.last) {
        await StepTimer.time(`Processing last commit comparison`, async () => {
            if (commitHashes.length < 2) {
                console.log(chalk.yellow('At least two commits are required for comparison.'));
                return;
            }
            const newerCommit = commitHashes[0];
            const olderCommit = commitHashes[1];
            if (options.ai) {
                await generateAIChangelogForCommits(olderCommit, newerCommit, filePath, provider, model, outputFile, verbose);
                return;
            }
            if (filePath) {
                console.log(chalk.blue(`Comparing commits for file: ${chalk.green(filePath)}`));
                console.log(chalk.blue(`Commits: ${chalk.green(olderCommit.substring(0, 7))} and ${chalk.green(newerCommit.substring(0, 7))}`));
            }
            else {
                try {
                    const repoUrl = runCommand('git remote get-url origin', { ignoreErrors: true }, false).trim();
                    if (repoUrl) {
                        console.log(chalk.blue(`Comparing commits for repository: ${chalk.hex('#FF69B4')(repoUrl)}`));
                    }
                    else {
                        console.log(chalk.blue(`Comparing commits for repository`));
                    }
                    console.log(chalk.blue(`Commits: ${chalk.green(olderCommit.substring(0, 7))} and ${chalk.green(newerCommit.substring(0, 7))}`));
                }
                catch (e) {
                    console.log(chalk.blue(`Comparing commits for repository`));
                    console.log(chalk.blue(`Commits: ${chalk.green(olderCommit.substring(0, 7))} and ${chalk.green(newerCommit.substring(0, 7))}`));
                }
            }
            const diff = getDiffBetweenCommits(olderCommit, newerCommit, filePath, verbose);
            if (outputFile) {
                let finalContent = diff;
                if (fs.existsSync(outputFile)) {
                    const existingContent = fs.readFileSync(outputFile, 'utf8');
                    finalContent = diff + '\n' + existingContent;
                }
                fs.writeFileSync(outputFile, finalContent);
                console.log(chalk.green(`Diff prepended to ${chalk.blue(outputFile)}`));
            }
            else {
                console.log(diff);
            }
        }, verbose);
        return;
    }
    if (options.ai) {
        await generateAIChangelog(filePath, provider, model, outputFile, verbose);
    }
    else {
        await StepTimer.time(`Processing standard changelog generation`, async () => {
            if (commitHashes.length === 0) {
                console.log(chalk.yellow('No commits found.'));
                return;
            }
            console.log(chalk.blue(`Found ${chalk.green(commitHashes.length.toString())} commits`));
            let allDiffs = '';
            for (let i = 1; i < commitHashes.length; i++) {
                const newerCommit = commitHashes[i - 1];
                const olderCommit = commitHashes[i];
                if (!olderCommit || !newerCommit) {
                    continue;
                }
                if (verbose) {
                    console.log(chalk.blue(`\n# Diff between ${chalk.green(olderCommit.substring(0, 7))} and ${chalk.green(newerCommit.substring(0, 7))}\n`));
                }
                const diff = getDiffBetweenCommits(olderCommit, newerCommit, filePath, verbose);
                console.log(diff);
                allDiffs += `

# Diff between ${olderCommit.substring(0, 7)} and ${newerCommit.substring(0, 7)}

`;
                allDiffs += diff;
            }
            if (outputFile) {
                fs.writeFileSync(outputFile, allDiffs);
                console.log(chalk.green(`All diffs saved to ${chalk.blue(outputFile)}`));
            }
            else {
                console.log(chalk.blue('\n\n=== ALL DIFFS CONCATENATED ==='));
                console.log(allDiffs);
            }
        }, verbose);
    }
}
async function main() {
    const program = new Command();
    program
        .name('git-changelog')
        .description('Generate changelogs from git history')
        .argument('[file]', 'file to generate changelog for (optional, entire repo if omitted)')
        .option('-a, --ai', 'generate AI-powered changelog')
        .option('-p, --provider <provider>', 'AI provider to use (default: gemini)', 'gemini')
        .option('-m, --model <model>', 'specify the model to use with the AI provider')
        .option('-o, --output <file>', 'output file (if not specified, output to console)')
        .option('-l, --last', 'compare only last & second last commit')
        .option('-v, --verbose', 'enable verbose logging')
        .action(async (filePath, options) => {
        await changelog({
            file: filePath,
            ai: options.ai,
            provider: options.provider,
            model: options.model,
            output: options.output,
            last: options.last,
            verbose: options.verbose
        });
    });
    program.parse();
}
if (typeof require !== 'undefined' && require.main === module) {
    main().catch(console.error);
}
//# sourceMappingURL=changelog.js.map