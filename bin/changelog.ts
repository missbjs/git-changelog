#!/usr/bin/env node

import { Command } from 'commander'
import { execSync, ExecSyncOptions } from 'child_process'
import * as fs from 'fs'
import * as path from 'path'
import chalk from 'chalk'

interface RunCommandOptions extends ExecSyncOptions {
    ignoreErrors?: boolean
}

function runCommand(command: string, options: RunCommandOptions = {}): string {
    try {
        const result = execSync(command, { encoding: 'utf-8', stdio: 'pipe', ...options })
        return result as string
    } catch (error: any) {
        if (options.ignoreErrors) {
            return error.stdout || ''
        }
        throw error
    }
}

/**
 * Generates documentation comments for file revisions based on git history
 * @param filePath - Path to the file to document
 * @returns Promise that resolves to true if successful
 */
export async function documentFileRevisions(filePath: string): Promise<boolean> {
    console.log(chalk.blue.bold(`Documenting revisions for file: ${chalk.green.bold(filePath)}...`))

    try {
        // Get all commit hashes for the file in reverse order (oldest first)
        const commitHashes = runCommand(`git log --reverse --pretty=format:"%H" -- "${filePath}"`, { ignoreErrors: true })
            .trim()
            .split('\n')
            .filter(hash => hash.length > 0)

        if (commitHashes.length === 0) {
            console.log(chalk.yellow.bold('No commits found for this file.'))
            return false
        }

        console.log(chalk.blue.bold(`Found ${commitHashes.length} commits for this file.`))

        // For each commit, analyze what changed
        for (let i = 1; i < commitHashes.length; i++) {
            const currentHash = commitHashes[i] || ''
            const previousHash = commitHashes[i - 1] || ''

            console.log(chalk.blue.bold(`\nAnalyzing changes between ${previousHash.substring(0, 7)} and ${currentHash.substring(0, 7)}...`))

            // Get the diff between these commits for this file
            const diff = runCommand(`git diff ${previousHash} ${currentHash} -- "${filePath}"`, { ignoreErrors: true }).trim()

            if (!diff) {
                console.log(chalk.gray('No meaningful changes in this commit.'))
                continue
            }

            // Try to generate documentation with AI
            let documentation = ''
            try {
                // In a real implementation, we would use an AI provider here
                // For now, we'll create a placeholder
                documentation = `// Commit ${currentHash.substring(0, 7)}: Changes detected\n`

                // Simple analysis of what might have changed
                if (diff.includes('+') || diff.includes('-')) {
                    const addedLines = (diff.match(/^\+/gm) || []).length
                    const removedLines = (diff.match(/^-/gm) || []).length
                    documentation += `// - ${addedLines} lines added, ${removedLines} lines removed\n`
                }
            } catch (error: any) {
                console.error(chalk.red.bold(`Failed to generate documentation for commit ${currentHash.substring(0, 7)}.`))
                documentation = `// Commit ${currentHash.substring(0, 7)}: Documentation generation failed\n`
            }

            console.log(chalk.green(documentation))
        }

        console.log(chalk.green.bold('\nFile revision documentation completed.'))
        return true
    } catch (error: any) {
        console.error(chalk.red.bold('Error:'), chalk.red(error.message))
        throw error
    }
}

/**
 * Generates a changelog based on git tags and diffs
 * @param changelogPath - Path to the changelog file
 * @returns Promise that resolves to true if successful
 */
export async function generateChangelog(changelogPath: string = 'CHANGELOG.md'): Promise<boolean> {
    console.log(chalk.blue.bold(`Generating changelog at: ${chalk.green.bold(changelogPath)}...`))

    try {
        // Get tags in descending order (newest first)
        const tagsOutput = runCommand('git tag --sort=-v:refname', { ignoreErrors: true }).trim()
        const tags = tagsOutput ? tagsOutput.split('\n').filter(tag => tag.length > 0) : []

        // If no tags found, we can't generate a proper changelog
        if (tags.length === 0) {
            console.log(chalk.yellow.bold('No tags found. At least one tag is required to generate a changelog.'))
            return false
        }

        console.log(chalk.blue.bold(`Found ${tags.length} tags.`))

        let changelogContent = ''

        // Check if changelog file already exists
        let existingContent = ''
        if (fs.existsSync(changelogPath)) {
            existingContent = fs.readFileSync(changelogPath, 'utf-8')
            console.log(chalk.blue.bold('Existing changelog found. Will prepend new changes.'))
        }

        // Process each tag pair
        for (let i = 0; i < tags.length - 1; i++) {
            const newerTag = tags[i]
            const olderTag = tags[i + 1]

            console.log(chalk.blue.bold(`\nProcessing changes between ${olderTag} and ${newerTag}...`))

            // Get the diff between tags (exclude node_modules and lock files for cleaner output)
            const diff = runCommand(`git diff ${olderTag} ${newerTag} -- . ':(exclude)node_modules' ':(exclude)*lock*' ':(exclude)*.log'`, { ignoreErrors: true }).trim()

            // Also get the list of files changed
            const filesChangedOutput = runCommand(`git diff --name-only ${olderTag} ${newerTag} -- . ':(exclude)node_modules' ':(exclude)*lock*' ':(exclude)*.log'`, { ignoreErrors: true }).trim()
            const filesChanged = filesChangedOutput ? filesChangedOutput.split('\n').filter(file => file.length > 0) : []

            // Process if we have either a diff or files changed
            if (!diff && filesChanged.length === 0) {
                console.log(chalk.gray('No significant changes between these tags.'))
                continue
            }

            // Generate changelog entry
            let changelogEntry = `## ${newerTag}:\n\n`

            try {
                // Categorize files by type using git diff --name-status
                let addedFiles: string[] = []
                let modifiedFiles: string[] = []
                let deletedFiles: string[] = []
                
                if (filesChanged.length > 0) {
                    filesChanged.forEach(file => {
                        try {
                            const statusOutput = runCommand(`git diff --name-status ${olderTag} ${newerTag} -- "${file}"`, { ignoreErrors: true }).trim()
                            if (statusOutput) {
                                const status = statusOutput.charAt(0)
                                switch (status) {
                                    case 'A':
                                        addedFiles.push(file)
                                        break
                                    case 'M':
                                        modifiedFiles.push(file)
                                        break
                                    case 'D':
                                        deletedFiles.push(file)
                                        break
                                    default:
                                        modifiedFiles.push(file)
                                        break
                                }
                            } else {
                                // If no status output, assume modified
                                modifiedFiles.push(file)
                            }
                        } catch (e) {
                            // If we can't determine status, consider it modified
                            modifiedFiles.push(file)
                        }
                    })
                } else if (diff) {
                    // If we have a diff but no files listed, there might be an issue with our filtering
                    // Let's try without filtering to see what we get
                    const allFilesChangedOutput = runCommand(`git diff --name-only ${olderTag} ${newerTag}`, { ignoreErrors: true }).trim()
                    const allFilesChanged = allFilesChangedOutput ? allFilesChangedOutput.split('\n').filter(file => file.length > 0) : []
                    
                    // Filter out node_modules and lock files from this list
                    const filteredFiles = allFilesChanged.filter(file => 
                        !file.includes('node_modules') && 
                        !file.includes('package-lock') && 
                        !file.includes('pnpm-lock') && 
                        !file.endsWith('.log')
                    )
                    
                    if (filteredFiles.length > 0) {
                        addedFiles = filteredFiles
                    }
                }

                // Summary section
                const totalFiles = addedFiles.length + modifiedFiles.length + deletedFiles.length
                changelogEntry += `### Summary\n`
                changelogEntry += `- ${chalk.blueBright(totalFiles.toString())} files changed\n`
                if (addedFiles.length > 0) {
                    changelogEntry += `- ${chalk.green(addedFiles.length.toString())} files added\n`
                }
                if (modifiedFiles.length > 0) {
                    changelogEntry += `- ${chalk.yellow(modifiedFiles.length.toString())} files modified\n`
                }
                if (deletedFiles.length > 0) {
                    changelogEntry += `- ${chalk.red(deletedFiles.length.toString())} files deleted\n`
                }
                changelogEntry += '\n'

                // Categorize changes based on file content and commit messages
                const commitMessages = runCommand(`git log --oneline ${olderTag}..${newerTag}`, { ignoreErrors: true }).trim()
                
                // Features (look for feature-related keywords)
                const featureKeywords = ['feat', 'feature', 'add', 'new', 'create']
                const hasFeatures = featureKeywords.some(keyword => 
                    commitMessages.toLowerCase().includes(keyword) || 
                    diff.toLowerCase().includes(keyword)
                )
                
                if (hasFeatures) {
                    changelogEntry += '### 🚀 Features\n\n'
                    if (addedFiles.length > 0) {
                        addedFiles.slice(0, 3).forEach(file => {
                            changelogEntry += `- Added ${file}\n`
                        })
                        if (addedFiles.length > 3) {
                            changelogEntry += `- ...and ${addedFiles.length - 3} more files\n`
                        }
                    }
                    changelogEntry += '\n'
                }

                // Bug Fixes (look for bug-related keywords)
                const bugKeywords = ['fix', 'bug', 'error', 'issue', 'problem']
                const hasBugFixes = bugKeywords.some(keyword => 
                    commitMessages.toLowerCase().includes(keyword) || 
                    diff.toLowerCase().includes(keyword)
                )
                
                if (hasBugFixes) {
                    changelogEntry += '### 🐛 Bug Fixes\n\n'
                    if (modifiedFiles.length > 0) {
                        modifiedFiles.slice(0, 3).forEach(file => {
                            changelogEntry += `- Fixed issues in ${file}\n`
                        })
                        if (modifiedFiles.length > 3) {
                            changelogEntry += `- ...and ${modifiedFiles.length - 3} more files\n`
                        }
                    }
                    changelogEntry += '\n'
                }

                // Documentation (look for documentation-related files)
                const docFiles = filesChanged.filter(f => 
                    f.includes('README') || 
                    f.includes('docs') || 
                    f.includes('CHANGELOG') ||
                    f.endsWith('.md')
                )
                
                if (docFiles.length > 0) {
                    changelogEntry += '### 📚 Documentation\n\n'
                    docFiles.slice(0, 3).forEach(file => {
                        changelogEntry += `- Updated ${file}\n`
                    })
                    if (docFiles.length > 3) {
                        changelogEntry += `- ...and ${docFiles.length - 3} more files\n`
                    }
                    changelogEntry += '\n'
                }

                // Build/CI changes (look for build-related files)
                const buildFiles = filesChanged.filter(f => 
                    f.includes('package') || 
                    f.includes('config') || 
                    f.includes('workflow') || 
                    f.includes('json') ||
                    f.includes('yml') ||
                    f.includes('yaml')
                )
                
                if (buildFiles.length > 0) {
                    changelogEntry += '### 🧱 Build/CI\n\n'
                    buildFiles.slice(0, 3).forEach(file => {
                        changelogEntry += `- Updated ${file}\n`
                    })
                    if (buildFiles.length > 3) {
                        changelogEntry += `- ...and ${buildFiles.length - 3} more files\n`
                    }
                    changelogEntry += '\n'
                }

                // File details section (group by extension, limit output)
                if (filesChanged.length > 0) {
                    changelogEntry += '### 📁 File Details\n\n'
                    // Group files by extension
                    const fileGroups: { [key: string]: string[] } = {}
                    filesChanged.forEach(file => {
                        const ext = path.extname(file) || '(no extension)'
                        if (!fileGroups[ext]) {
                            fileGroups[ext] = []
                        }
                        fileGroups[ext].push(file)
                    })
                    
                    // Show up to 3 files per extension type
                    Object.keys(fileGroups).slice(0, 5).forEach(ext => {
                        const files = fileGroups[ext] || []
                        changelogEntry += `**${ext} files (${files.length} total):**\n`
                        files.slice(0, 3).forEach(file => {
                            changelogEntry += `- ${file}\n`
                        })
                        if (files.length > 3) {
                            changelogEntry += `- ...and ${files.length - 3} more\n`
                        }
                        changelogEntry += '\n'
                    })
                    
                    if (Object.keys(fileGroups).length > 5) {
                        changelogEntry += `*...and ${Object.keys(fileGroups).length - 5} more file types*\n\n`
                    }
                }

                // Statistics
                const addedLines = (diff.match(/^\+/gm) || []).length
                const removedLines = (diff.match(/^-/gm) || []).length
                changelogEntry += `### 📊 Statistics\n`
                changelogEntry += `- ${chalk.green('+' + addedLines)} lines added\n`
                changelogEntry += `- ${chalk.red('-' + removedLines)} lines deleted\n`
                changelogEntry += `- Net change: ${chalk.blueBright(((addedLines - removedLines) > 0 ? '+' : '') + (addedLines - removedLines))} lines\n\n`
            } catch (error: any) {
                console.error(chalk.red.bold(`Failed to generate changelog entry for ${newerTag}.`))
                changelogEntry += `### Changes in ${newerTag}\n\n`
            }

            changelogContent += changelogEntry
        }

        // Write to changelog file
        if (existingContent) {
            // Prepend new content to existing content
            fs.writeFileSync(changelogPath, changelogContent + '\n' + existingContent)
        } else {
            // Write new content
            fs.writeFileSync(changelogPath, changelogContent)
        }

        console.log(chalk.green.bold('\nChangelog generation completed.'))
        return true
    } catch (error: any) {
        console.error(chalk.red.bold('Error:'), chalk.red(error.message))
        throw error
    }
}

// CLI setup
const program = new Command()

program
    .name('git-changelog')
    .description(chalk.blue('CLI tool that generates changelogs and documents file revisions from git history'))
    .argument('[file]', 'file to document revisions for')
    .option('-o, --output <file>', 'output changelog file (default: CHANGELOG.md)', 'CHANGELOG.md')
    .option('-t, --tags', 'generate changelog based on tags')
    .action(async (file, options) => {
        try {
            if (options.tags) {
                // Generate changelog based on tags
                await generateChangelog(options.output)
            } else if (file) {
                // Document revisions for specific file
                await documentFileRevisions(file)
            } else {
                // Show help if no arguments provided
                program.help()
            }
        } catch (error) {
            process.exit(1)
        }
    })

program.parse()console.log('This is a feature addition');
