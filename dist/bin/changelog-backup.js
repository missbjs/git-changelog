#!/usr/bin/env node
import { Command } from 'commander';
import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import chalk from 'chalk';
function runCommand(command, options = {}) {
    try {
        const result = execSync(command, { encoding: 'utf-8', stdio: 'pipe', ...options });
        return result;
    }
    catch (error) {
        if (options.ignoreErrors) {
            return error.stdout || '';
        }
        throw error;
    }
}
function summarizeFileChanges(files) {
    if (files.length === 0)
        return [];
    const summary = [];
    const byExtension = {};
    const byDirectory = {};
    files.forEach(file => {
        const ext = path.extname(file) || 'no extension';
        byExtension[ext] = (byExtension[ext] || 0) + 1;
        const dir = path.dirname(file);
        if (dir && dir !== '.') {
            byDirectory[dir] = (byDirectory[dir] || 0) + 1;
        }
    });
    Object.keys(byExtension).forEach(ext => {
        const count = byExtension[ext] || 0;
        if (ext === 'no extension') {
            summary.push(`Modified ${count} files`);
        }
        else {
            summary.push(`Modified ${count} ${ext} files`);
        }
    });
    Object.keys(byDirectory).forEach(dir => {
        const count = byDirectory[dir] || 0;
        if (count > 3) {
            summary.push(`Modified ${count} files in ${dir} directory`);
        }
    });
    return summary;
}
export async function documentFileRevisions(filePath, useFollow = false, programInstance) {
    console.log(chalk.blue.bold(`Documenting revisions for file: ${chalk.green.bold(filePath)}...`));
    try {
        const followFlag = useFollow ? '--follow' : '';
        const commitHashes = runCommand(`git log --reverse --pretty=format:"%H" ${followFlag} -- "${filePath}"`, { ignoreErrors: true })
            .trim()
            .split('\n')
            .filter(hash => hash.length > 0);
        if (commitHashes.length === 0) {
            console.log(chalk.yellow.bold('No commits found for this file.'));
            return false;
        }
        console.log(chalk.blue.bold(`Found ${commitHashes.length} commits for this file.`));
        const allDiffs = [];
        for (let i = 0; i < commitHashes.length; i++) {
            const currentHash = commitHashes[i] || '';
            console.log(chalk.blue.bold(`\n🔸 Commit: ${currentHash}`));
            const diff = runCommand(`git show ${currentHash} -- "${filePath}"`, { ignoreErrors: true }).trim();
            if (!diff) {
                console.log(chalk.gray('No changes in this commit.'));
                continue;
            }
            console.log(diff);
            allDiffs.push({ hash: currentHash, diff });
        }
        if (allDiffs.length > 0) {
            console.log(chalk.blue.bold(`\nGenerating comprehensive documentation with AI for all ${allDiffs.length} commits...`));
            try {
                let combinedContent = `File: ${filePath}\n`;
                combinedContent += `Total commits analyzed: ${allDiffs.length}\n\n`;
                combinedContent += "Commit history and changes:\n\n";
                allDiffs.forEach(({ hash, diff }, index) => {
                    combinedContent += `Commit ${index + 1} (${hash.substring(0, 7)}):\n`;
                    combinedContent += diff + "\n\n";
                });
                const tempPath = path.join(process.cwd(), `git_diff_combined_${Date.now()}.txt`);
                fs.writeFileSync(tempPath, combinedContent);
                try {
                    console.log(chalk.blue.bold(`Generating documentation with AI...`));
                    const opts = programInstance.opts();
                    const provider = opts.provider || 'gemini';
                    const promptArg = opts.promptArg || '-p';
                    const aiPrompt = `You are a senior software engineer tasked with documenting code changes. Analyze the complete git commit history for the file "${filePath}" and provide comprehensive documentation in the format of code comments that explain what this file does.

Instructions:
1. Understand the overall purpose and evolution of the file from the provided git history
2. Identify key features that were added over time
3. Note any major changes or refactoring that occurred
4. Describe the current functionality of the file
5. Format your response as clear, structured documentation comments that would be suitable to place at the top of the file
6. Focus on explaining WHAT the code does rather than HOW it does it
7. Be concise but thorough

Here is the complete git commit history for analysis:

${combinedContent}`;
                    const promptPath = path.join(process.cwd(), `git_prompt_${Date.now()}.txt`);
                    fs.writeFileSync(promptPath, aiPrompt);
                    const documentation = runCommand(`${provider} ${promptArg} "@${promptPath}"`, { ignoreErrors: true }).trim();
                    try {
                        fs.unlinkSync(promptPath);
                    }
                    catch (error) {
                    }
                    if (documentation && documentation.length > 20) {
                        console.log(chalk.green.bold('Generated comprehensive documentation:'));
                        console.log(chalk.green(documentation));
                    }
                    else {
                        console.log(chalk.yellow.bold('AI response was too brief. Generating documentation for individual commits...'));
                        for (const { hash, diff } of allDiffs) {
                            try {
                                const individualTempPath = path.join(process.cwd(), `git_diff_${hash.substring(0, 7)}.txt`);
                                fs.writeFileSync(individualTempPath, diff);
                                const individualDoc = runCommand(`${provider} ${promptArg} "@${individualTempPath}"`, { ignoreErrors: true }).trim();
                                try {
                                    fs.unlinkSync(individualTempPath);
                                }
                                catch (error) {
                                }
                                if (individualDoc && individualDoc.length > 10) {
                                    console.log(chalk.green.bold(`\nDocumentation for commit ${hash.substring(0, 7)}:`));
                                    console.log(chalk.green(individualDoc));
                                }
                            }
                            catch (error) {
                                console.error(chalk.red.bold(`Failed to generate documentation for commit ${hash.substring(0, 7)}.`));
                            }
                        }
                    }
                }
                catch (error) {
                    console.error(chalk.red.bold(`Failed to generate documentation with AI.`));
                    console.error(chalk.red('Make sure the AI tool is installed and accessible.'));
                    console.error(chalk.gray.dim('Error details:'), chalk.gray(error.message));
                }
                try {
                    fs.unlinkSync(tempPath);
                }
                catch (error) {
                }
            }
            catch (error) {
                console.error(chalk.red.bold(`Failed to generate comprehensive documentation.`));
                console.error(chalk.red(error.message));
            }
        }
        else {
            console.log(chalk.yellow.bold('No changes to document.'));
        }
        console.log(chalk.green.bold('\nFile revision documentation completed.'));
        return true;
    }
    catch (error) {
        console.error(chalk.red.bold('Error:'), chalk.red(error.message));
        throw error;
    }
}
export async function generateChangelog(changelogPath = 'CHANGELOG.md') {
    console.log(chalk.blue.bold(`Generating changelog at: ${chalk.green.bold(changelogPath)}...`));
    try {
        const tagsOutput = runCommand('git tag --sort=-v:refname', { ignoreErrors: true }).trim();
        const tags = tagsOutput ? tagsOutput.split('\n').filter(tag => tag.length > 0) : [];
        if (tags.length === 0) {
            console.log(chalk.yellow.bold('No tags found. At least one tag is required to generate a changelog.'));
            return false;
        }
        console.log(chalk.blue.bold(`Found ${tags.length} tags.`));
        let changelogContent = '';
        let existingContent = '';
        if (fs.existsSync(changelogPath)) {
            existingContent = fs.readFileSync(changelogPath, 'utf-8');
            console.log(chalk.blue.bold('Existing changelog found. Will prepend new changes.'));
        }
        for (let i = 0; i < tags.length - 1; i++) {
            const newerTag = tags[i];
            const olderTag = tags[i + 1];
            console.log(chalk.blue.bold(`\nProcessing changes between ${olderTag} and ${newerTag}...`));
            const diff = runCommand(`git diff ${olderTag} ${newerTag} -- . ':(exclude)node_modules' ':(exclude)*lock*' ':(exclude)*.log'`, { ignoreErrors: true }).trim();
            const filesChangedOutput = runCommand(`git diff --name-only ${olderTag} ${newerTag} -- . ':(exclude)node_modules' ':(exclude)*lock*' ':(exclude)*.log'`, { ignoreErrors: true }).trim();
            const filesChanged = filesChangedOutput ? filesChangedOutput.split('\n').filter(file => file.length > 0) : [];
            if (!diff && filesChanged.length === 0) {
                console.log(chalk.gray('No significant changes between these tags.'));
                continue;
            }
            let changelogEntry = `## ${newerTag}:\n\n`;
            try {
                let addedFiles = [];
                let modifiedFiles = [];
                let deletedFiles = [];
                if (filesChanged.length > 0) {
                    filesChanged.forEach(file => {
                        try {
                            const statusOutput = runCommand(`git diff --name-status ${olderTag} ${newerTag} -- "${file}"`, { ignoreErrors: true }).trim();
                            if (statusOutput) {
                                const status = statusOutput.charAt(0);
                                switch (status) {
                                    case 'A':
                                        addedFiles.push(file);
                                        break;
                                    case 'M':
                                        modifiedFiles.push(file);
                                        break;
                                    case 'D':
                                        deletedFiles.push(file);
                                        break;
                                    default:
                                        modifiedFiles.push(file);
                                        break;
                                }
                            }
                            else {
                                modifiedFiles.push(file);
                            }
                        }
                        catch (e) {
                            modifiedFiles.push(file);
                        }
                    });
                }
                else if (diff) {
                    const allFilesChangedOutput = runCommand(`git diff --name-only ${olderTag} ${newerTag}`, { ignoreErrors: true }).trim();
                    const allFilesChanged = allFilesChangedOutput ? allFilesChangedOutput.split('\n').filter(file => file.length > 0) : [];
                    const filteredFiles = allFilesChanged.filter(file => !file.includes('node_modules') &&
                        !file.includes('package-lock') &&
                        !file.includes('pnpm-lock') &&
                        !file.endsWith('.log'));
                    if (filteredFiles.length > 0) {
                        addedFiles = filteredFiles;
                    }
                }
                const totalFiles = addedFiles.length + modifiedFiles.length + deletedFiles.length;
                changelogEntry += `### Summary\n`;
                changelogEntry += `- ${chalk.blueBright(totalFiles.toString())} files changed\n`;
                if (addedFiles.length > 0) {
                    changelogEntry += `- ${chalk.green(addedFiles.length.toString())} files added\n`;
                }
                if (modifiedFiles.length > 0) {
                    changelogEntry += `- ${chalk.yellow(modifiedFiles.length.toString())} files modified\n`;
                }
                if (deletedFiles.length > 0) {
                    changelogEntry += `- ${chalk.red(deletedFiles.length.toString())} files deleted\n`;
                }
                changelogEntry += '\n';
                const commitMessages = runCommand(`git log --oneline ${olderTag}..${newerTag}`, { ignoreErrors: true }).trim();
                const commits = commitMessages ? commitMessages.split('\n').filter(line => line.length > 0) : [];
                if (commits.length > 0) {
                    changelogEntry += `### Commit History\n`;
                    commits.slice(0, 10).forEach(commit => {
                        changelogEntry += `- ${commit}\n`;
                    });
                    if (commits.length > 10) {
                        changelogEntry += `- ...and ${commits.length - 10} more commits\n`;
                    }
                    changelogEntry += '\n';
                }
                const lowerCaseDiff = diff.toLowerCase();
                const lowerCaseCommits = commitMessages.toLowerCase();
                const featureKeywords = ['feat', 'feature', 'add', 'new', 'create', 'implement'];
                const hasFeatures = featureKeywords.some(keyword => lowerCaseCommits.includes(keyword) ||
                    lowerCaseDiff.includes(keyword));
                if (hasFeatures) {
                    changelogEntry += '### 🚀 Features\n\n';
                    const featureCommits = commits.filter(commit => featureKeywords.some(keyword => commit.toLowerCase().includes(keyword)));
                    if (featureCommits.length > 0) {
                        const uniqueFeatures = Array.from(new Set(featureCommits.map(commit => {
                            const parts = commit.split(':');
                            return parts.length > 1 ? parts[1].trim() : commit;
                        })));
                        uniqueFeatures.slice(0, 5).forEach(feature => {
                            changelogEntry += `- ${feature.charAt(0).toUpperCase() + feature.slice(1)}\n`;
                        });
                        if (uniqueFeatures.length > 5) {
                            changelogEntry += `- And ${uniqueFeatures.length - 5} more features\n`;
                        }
                    }
                    else if (addedFiles.length > 0) {
                        const featureSummary = summarizeFileChanges(addedFiles);
                        featureSummary.forEach((summary) => {
                            changelogEntry += `- ${summary}\n`;
                        });
                    }
                    changelogEntry += '\n';
                }
                const bugKeywords = ['fix', 'bug', 'error', 'issue', 'problem', 'resolve'];
                const hasBugFixes = bugKeywords.some(keyword => lowerCaseCommits.includes(keyword) ||
                    lowerCaseDiff.includes(keyword));
                if (hasBugFixes) {
                    changelogEntry += '### 🐛 Bug Fixes\n\n';
                    const fixCommits = commits.filter(commit => bugKeywords.some(keyword => commit.toLowerCase().includes(keyword)));
                    if (fixCommits.length > 0) {
                        const uniqueFixes = [...new Set(fixCommits.map(commit => {
                                const parts = commit.split(':');
                                return parts.length > 1 ? parts[1].trim() : commit;
                            }))];
                        uniqueFixes.slice(0, 5).forEach(fix => {
                            changelogEntry += `- ${fix.charAt(0).toUpperCase() + fix.slice(1)}\n`;
                        });
                        if (uniqueFixes.length > 5) {
                            changelogEntry += `- And ${uniqueFixes.length - 5} more fixes\n`;
                        }
                    }
                    else if (modifiedFiles.length > 0) {
                        const fixSummary = summarizeFileChanges(modifiedFiles);
                        fixSummary.forEach((summary) => {
                            changelogEntry += `- ${summary}\n`;
                        });
                    }
                    changelogEntry += '\n';
                }
                const perfKeywords = ['perf', 'performance', 'optimize', 'improve', 'speed', 'fast'];
                const hasPerfImprovements = perfKeywords.some(keyword => lowerCaseCommits.includes(keyword) ||
                    lowerCaseDiff.includes(keyword));
                if (hasPerfImprovements) {
                    changelogEntry += '### ⚡ Performance Improvements\n\n';
                    const perfCommits = commits.filter(commit => perfKeywords.some(keyword => commit.toLowerCase().includes(keyword)));
                    if (perfCommits.length > 0) {
                        const uniquePerf = [...new Set(perfCommits.map(commit => {
                                const parts = commit.split(':');
                                return parts.length > 1 ? parts[1].trim() : commit;
                            }))];
                        uniquePerf.slice(0, 3).forEach(perf => {
                            changelogEntry += `- ${perf.charAt(0).toUpperCase() + perf.slice(1)}\n`;
                        });
                    }
                    else {
                        changelogEntry += '- Various performance optimizations\n';
                    }
                    changelogEntry += '\n';
                }
                const refactorKeywords = ['refactor', 'restructure', 'clean', 'tidy'];
                const hasRefactoring = refactorKeywords.some(keyword => lowerCaseCommits.includes(keyword) ||
                    lowerCaseDiff.includes(keyword));
                if (hasRefactoring) {
                    changelogEntry += '### 🔄 Refactoring\n\n';
                    const refactorCommits = commits.filter(commit => refactorKeywords.some(keyword => commit.toLowerCase().includes(keyword)));
                    if (refactorCommits.length > 0) {
                        const uniqueRefactor = [...new Set(refactorCommits.map(commit => {
                                const parts = commit.split(':');
                                return parts.length > 1 ? parts[1].trim() : commit;
                            }))];
                        uniqueRefactor.slice(0, 3).forEach(refactor => {
                            changelogEntry += `- ${refactor.charAt(0).toUpperCase() + refactor.slice(1)}\n`;
                        });
                    }
                    else {
                        changelogEntry += '- Code refactoring for better maintainability\n';
                    }
                    changelogEntry += '\n';
                }
                const docFiles = filesChanged.filter(f => f.includes('README') ||
                    f.includes('docs') ||
                    f.includes('CHANGELOG') ||
                    f.includes('doc') ||
                    f.endsWith('.md'));
                if (docFiles.length > 0) {
                    changelogEntry += '### 📚 Documentation\n\n';
                    const docKeywords = ['docs', 'documentation', 'readme', 'changelog', 'doc'];
                    const docCommits = commits.filter(commit => docKeywords.some(keyword => commit.toLowerCase().includes(keyword)));
                    if (docCommits.length > 0) {
                        const uniqueDocs = [...new Set(docCommits.map(commit => {
                                const parts = commit.split(':');
                                return parts.length > 1 ? parts[1].trim() : commit;
                            }))];
                        uniqueDocs.slice(0, 3).forEach(doc => {
                            changelogEntry += `- ${doc.charAt(0).toUpperCase() + doc.slice(1)}\n`;
                        });
                    }
                    else {
                        changelogEntry += `- Updated ${docFiles.length} documentation files\n`;
                    }
                    changelogEntry += '\n';
                }
                const buildFiles = filesChanged.filter(f => f.includes('package') ||
                    f.includes('config') ||
                    f.includes('workflow') ||
                    f.includes('ci') ||
                    f.includes('json') ||
                    f.includes('yml') ||
                    f.includes('yaml') ||
                    f.includes('.lock'));
                if (buildFiles.length > 0) {
                    changelogEntry += '### 🧱 Build/CI\n\n';
                    const buildKeywords = ['build', 'ci', 'deploy', 'release', 'publish'];
                    const buildCommits = commits.filter(commit => buildKeywords.some(keyword => commit.toLowerCase().includes(keyword)));
                    if (buildCommits.length > 0) {
                        const uniqueBuild = [...new Set(buildCommits.map(commit => {
                                const parts = commit.split(':');
                                return parts.length > 1 ? parts[1].trim() : commit;
                            }))];
                        uniqueBuild.slice(0, 3).forEach(build => {
                            changelogEntry += `- ${build.charAt(0).toUpperCase() + build.slice(1)}\n`;
                        });
                    }
                    else {
                        changelogEntry += `- Updated ${buildFiles.length} build configuration files\n`;
                    }
                    changelogEntry += '\n';
                }
                const breakingKeywords = ['breaking', 'break', 'compat', 'incompat'];
                const hasBreakingChanges = breakingKeywords.some(keyword => lowerCaseCommits.includes(keyword) ||
                    lowerCaseDiff.includes(keyword));
                if (hasBreakingChanges) {
                    changelogEntry += '### ⚠️ Breaking Changes\n\n';
                    const breakingCommits = commits.filter(commit => breakingKeywords.some(keyword => commit.toLowerCase().includes(keyword)));
                    if (breakingCommits.length > 0) {
                        const uniqueBreaking = [...new Set(breakingCommits.map(commit => {
                                const parts = commit.split(':');
                                return parts.length > 1 ? parts[1].trim() : commit;
                            }))];
                        uniqueBreaking.slice(0, 3).forEach(breaking => {
                            changelogEntry += `- ${breaking.charAt(0).toUpperCase() + breaking.slice(1)}\n`;
                        });
                    }
                    else {
                        changelogEntry += '- This release contains breaking changes\n';
                    }
                    changelogEntry += '\n';
                }
                if (filesChanged.length > 0 && filesChanged.length <= 50) {
                    changelogEntry += '### 📁 File Details\n\n';
                    const fileGroups = {};
                    filesChanged.forEach(file => {
                        const ext = path.extname(file) || '(no extension)';
                        if (!fileGroups[ext]) {
                            fileGroups[ext] = [];
                        }
                        fileGroups[ext].push(file);
                    });
                    Object.keys(fileGroups).forEach(ext => {
                        const files = fileGroups[ext] || [];
                        changelogEntry += `**${ext} files (${files.length} total):**\n`;
                        files.slice(0, 10).forEach(file => {
                            let statusIndicator = '📝';
                            if (addedFiles.includes(file)) {
                                statusIndicator = '🆕';
                            }
                            else if (deletedFiles.includes(file)) {
                                statusIndicator = '🗑️';
                            }
                            changelogEntry += `- ${statusIndicator} ${file}\n`;
                        });
                        if (files.length > 10) {
                            changelogEntry += `- ...and ${files.length - 10} more\n`;
                        }
                        changelogEntry += '\n';
                    });
                }
                else if (filesChanged.length > 50) {
                    changelogEntry += '### 📁 File Details\n\n';
                    changelogEntry += `*${filesChanged.length} files changed in this release. Showing key files only.*\n\n`;
                    filesChanged.slice(0, 20).forEach(file => {
                        let statusIndicator = '📝';
                        if (addedFiles.includes(file)) {
                            statusIndicator = '🆕';
                        }
                        else if (deletedFiles.includes(file)) {
                            statusIndicator = '🗑️';
                        }
                        changelogEntry += `- ${statusIndicator} ${file}\n`;
                    });
                    changelogEntry += `- ...and ${filesChanged.length - 20} more files\n\n`;
                }
                const addedLines = (diff.match(/^\+/gm) || []).length;
                const removedLines = (diff.match(/^-/gm) || []).length;
                changelogEntry += `### 📊 Statistics\n`;
                changelogEntry += `- ${chalk.green('+' + addedLines)} lines added\n`;
                changelogEntry += `- ${chalk.red('-' + removedLines)} lines deleted\n`;
                changelogEntry += `- Net change: ${chalk.blueBright(((addedLines - removedLines) > 0 ? '+' : '') + (addedLines - removedLines))} lines\n`;
                if (commits.length > 0) {
                    changelogEntry += `- ${commits.length} commits\n`;
                }
                changelogEntry += '\n';
            }
            catch (error) {
                console.error(chalk.red.bold(`Failed to generate changelog entry for ${newerTag}.`));
                changelogEntry += `### Changes in ${newerTag}\n\n`;
            }
            changelogContent += changelogEntry;
        }
        if (existingContent) {
            fs.writeFileSync(changelogPath, changelogContent + '\n' + existingContent);
        }
        else {
            fs.writeFileSync(changelogPath, changelogContent);
        }
        console.log(chalk.green.bold('\nChangelog generation completed.'));
        return true;
    }
    catch (error) {
        console.error(chalk.red.bold('Error:'), chalk.red(error.message));
        throw error;
    }
}
const program = new Command();
program
    .name('git-changelog')
    .description(chalk.blue('CLI tool that generates changelogs and documents file revisions from git history'))
    .argument('[file]', 'file to document revisions for')
    .option('-o, --output <file>', 'output changelog file (default: CHANGELOG.md)', 'CHANGELOG.md')
    .option('-t, --tags', 'generate changelog based on tags')
    .option('-f, --follow', 'follow file history across renames')
    .option('-p, --prompt-arg <arg>', 'specify the prompt argument to pass to the AI tool', '-p')
    .option('--provider <provider>', 'specify the AI provider to use (gemini, qwen, claude, codex, continue, or any string)', 'gemini')
    .action(async (file, options) => {
    try {
        if (options.tags) {
            await generateChangelog(options.output);
        }
        else if (file) {
            await documentFileRevisions(file, options.follow, program);
        }
        else {
            program.help();
        }
    }
    catch (error) {
        process.exit(1);
    }
});
program.parse();
//# sourceMappingURL=changelog-backup.js.map