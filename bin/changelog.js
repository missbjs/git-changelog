#!/usr/bin/env node
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.changelog = changelog;
var child_process_1 = require("child_process");
var fs = __importStar(require("fs"));
var path = __importStar(require("path"));
var commander_1 = require("commander");
var chalk_1 = __importDefault(require("chalk"));
// Timer utility for logging step durations
var StepTimer = /** @class */ (function () {
    function StepTimer(stepName, verbose) {
        if (verbose === void 0) { verbose = false; }
        this.stepName = stepName;
        this.startTime = Date.now();
        this.verbose = verbose;
        if (this.verbose) {
            console.log(chalk_1.default.blue("\n[START] ".concat(this.stepName)));
        }
    }
    StepTimer.prototype.end = function () {
        var duration = Date.now() - this.startTime;
        if (this.verbose) {
            console.log(chalk_1.default.green("[END] ".concat(this.stepName, " - Duration: ").concat(duration, "ms")));
        }
    };
    StepTimer.time = function (stepName_1, fn_1) {
        return __awaiter(this, arguments, void 0, function (stepName, fn, verbose) {
            var timer, result, error_1;
            if (verbose === void 0) { verbose = false; }
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        timer = new StepTimer(stepName, verbose);
                        _a.label = 1;
                    case 1:
                        _a.trys.push([1, 3, , 4]);
                        return [4 /*yield*/, fn()];
                    case 2:
                        result = _a.sent();
                        timer.end();
                        return [2 /*return*/, result];
                    case 3:
                        error_1 = _a.sent();
                        timer.end();
                        throw error_1;
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    StepTimer.timeSync = function (stepName, fn, verbose) {
        if (verbose === void 0) { verbose = false; }
        var timer = new StepTimer(stepName, verbose);
        try {
            var result = fn();
            timer.end();
            return result;
        }
        catch (error) {
            timer.end();
            throw error;
        }
    };
    return StepTimer;
}());
function runCommand(command, options, verbose) {
    if (verbose === void 0) { verbose = false; }
    return StepTimer.timeSync("Executing command: ".concat(command), function () {
        try {
            // Increase max buffer size for large diffs
            var execOptions = {
                encoding: 'utf-8',
                maxBuffer: (options === null || options === void 0 ? void 0 : options.maxBuffer) || 1024 * 1024 * 10 // 10MB default
            };
            var result = (0, child_process_1.execSync)(command, execOptions);
            return result.trim();
        }
        catch (error) {
            if (options && options.ignoreErrors) {
                return error.stdout ? error.stdout.trim() : '';
            }
            if (!options || !options.suppressErrorOutput) {
                console.error(chalk_1.default.red("Error executing command: ".concat(command)));
                if (error.stderr) {
                    console.error(chalk_1.default.red("Error details: ".concat(error.stderr)));
                }
            }
            return '';
        }
    }, verbose);
}
function getCommitHashes(filePath, verbose) {
    if (verbose === void 0) { verbose = false; }
    return StepTimer.timeSync('Retrieving commit hashes', function () {
        if (filePath) {
            var followFlag = '--follow';
            // Get commits in reverse chronological order (newest first)
            var commitHashes = runCommand("git log --pretty=format:\"%H\" ".concat(followFlag, " -- \"").concat(filePath, "\""), undefined, verbose)
                .split('\n')
                .filter(function (hash) { return hash.length > 0; });
            return commitHashes;
        }
        else {
            // Get all commits for the entire repository
            var commitHashes = runCommand("git log --pretty=format:\"%H\"", undefined, verbose)
                .split('\n')
                .filter(function (hash) { return hash.length > 0; });
            return commitHashes;
        }
    }, verbose);
}
function getDiffBetweenCommits(olderCommit, newerCommit, filePath, verbose) {
    if (verbose === void 0) { verbose = false; }
    return StepTimer.timeSync("Getting diff between ".concat(olderCommit.substring(0, 7), " and ").concat(newerCommit.substring(0, 7)), function () {
        try {
            if (filePath) {
                return runCommand("git diff ".concat(olderCommit, " ").concat(newerCommit, " -- \"").concat(filePath, "\""), { suppressErrorOutput: true, maxBuffer: 1024 * 1024 * 50 }, verbose); // 50MB for file diffs
            }
            else {
                // Get diff for entire repository with larger buffer
                return runCommand("git diff ".concat(olderCommit, " ").concat(newerCommit), { suppressErrorOutput: true, maxBuffer: 1024 * 1024 * 100 }, verbose); // 100MB for repo diffs
            }
        }
        catch (error) {
            console.error(chalk_1.default.red("Error getting diff between ".concat(olderCommit, " and ").concat(newerCommit)));
            return '';
        }
    }, verbose);
}
function generateAIChangelogForCommits(olderCommit_1, newerCommit_1, filePath_1, provider_1, model_1, outputFile_1) {
    return __awaiter(this, arguments, void 0, function (olderCommit, newerCommit, filePath, provider, model, outputFile, verbose) {
        var _this = this;
        if (verbose === void 0) { verbose = false; }
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, StepTimer.time("Generating AI changelog for commits ".concat(olderCommit.substring(0, 7), " and ").concat(newerCommit.substring(0, 7)), function () { return __awaiter(_this, void 0, void 0, function () {
                        var repoUrl, diff, target, aiPrompt, tempPath, command, changelogContent, rawContent;
                        return __generator(this, function (_a) {
                            try {
                                // Always show this message, regardless of verbose setting
                                // Show repository URL or file path with commits on next line
                                if (filePath) {
                                    console.log(chalk_1.default.blue("Generating AI-powered changelog for file: ".concat(chalk_1.default.green(filePath))));
                                    console.log(chalk_1.default.blue("Commits: ".concat(chalk_1.default.green(olderCommit.substring(0, 7)), " and ").concat(chalk_1.default.green(newerCommit.substring(0, 7)))));
                                }
                                else {
                                    // Get repository URL
                                    try {
                                        repoUrl = runCommand('git remote get-url origin', { ignoreErrors: true }, false).trim();
                                        if (repoUrl) {
                                            console.log(chalk_1.default.blue("Generating AI-powered changelog for repository: ".concat(chalk_1.default.hex('#FF69B4')(repoUrl))));
                                        }
                                        else {
                                            console.log(chalk_1.default.blue("Generating AI-powered changelog for repository"));
                                        }
                                        console.log(chalk_1.default.blue("Commits: ".concat(chalk_1.default.green(olderCommit.substring(0, 7)), " and ").concat(chalk_1.default.green(newerCommit.substring(0, 7)))));
                                    }
                                    catch (e) {
                                        console.log(chalk_1.default.blue("Generating AI-powered changelog for repository"));
                                        console.log(chalk_1.default.blue("Commits: ".concat(chalk_1.default.green(olderCommit.substring(0, 7)), " and ").concat(chalk_1.default.green(newerCommit.substring(0, 7)))));
                                    }
                                }
                                diff = getDiffBetweenCommits(olderCommit, newerCommit, filePath, verbose);
                                target = filePath ? "file \"".concat(filePath, "\"") : 'repository';
                                aiPrompt = "You are a senior software engineer tasked with documenting the revision history for the ".concat(target, ". Analyze the following git diff between two consecutive commits and provide a concise changelog in markdown format.\n\nInstructions:\n1. Identify what changed between these commits\n2. Document new features, bug fixes, refactorings, or other significant changes\n3. Group changes by type if applicable\n4. Format your response as a well-structured changelog with proper headings and lists\n5. Focus on explaining WHAT changed rather than HOW it changed\n6. Be concise but thorough\n\nHere is the git diff for analysis:\n\n").concat(diff);
                                tempPath = path.join(process.cwd(), "git_diff_".concat(Date.now(), ".txt"));
                                fs.writeFileSync(tempPath, aiPrompt);
                                // Always show this message, regardless of verbose setting
                                if (verbose) {
                                    console.log(chalk_1.default.blue("Diff file generated at: ".concat(tempPath)));
                                }
                                try {
                                    command = model ? "".concat(provider, " --model ").concat(model, " ").concat(provider === 'gemini' ? '-p' : '--prompt', " \"@").concat(tempPath, "\"") : "".concat(provider, " ").concat(provider === 'gemini' ? '-p' : '--prompt', " \"@").concat(tempPath, "\"");
                                    changelogContent = runCommand(command, { ignoreErrors: true }, verbose).trim();
                                    // Clean up temp file
                                    try {
                                        fs.unlinkSync(tempPath);
                                    }
                                    catch (error) {
                                        // Ignore cleanup errors
                                    }
                                    // Handle output - only save to file if outputFile is specified
                                    if (outputFile) {
                                        if (changelogContent && changelogContent.length > 10) {
                                            fs.writeFileSync(outputFile, changelogContent);
                                            console.log(chalk_1.default.green("AI-powered changelog successfully generated and saved to ".concat(chalk_1.default.blue(outputFile))));
                                        }
                                        else {
                                            console.log(chalk_1.default.yellow('AI response was too brief. Saving raw diff instead.'));
                                            fs.writeFileSync(outputFile, "# Changelog for ".concat(filePath || 'repository', "\n\n## Changes between ").concat(olderCommit.substring(0, 7), " and ").concat(newerCommit.substring(0, 7), "\n\n").concat(diff));
                                            console.log(chalk_1.default.green("Raw diff saved to ".concat(chalk_1.default.blue(outputFile))));
                                        }
                                    }
                                    else {
                                        // Output to console if no file specified
                                        if (changelogContent && changelogContent.length > 10) {
                                            console.log(changelogContent);
                                        }
                                        else {
                                            console.log("# Changelog for ".concat(filePath || 'repository', "\n\n## Changes between ").concat(olderCommit.substring(0, 7), " and ").concat(newerCommit.substring(0, 7), "\n\n").concat(diff));
                                        }
                                    }
                                }
                                catch (error) {
                                    // Clean up temp file
                                    try {
                                        fs.unlinkSync(tempPath);
                                    }
                                    catch (cleanupError) {
                                        // Ignore cleanup errors
                                    }
                                    // If the primary provider fails, handle output appropriately
                                    console.error(chalk_1.default.red("Failed to generate AI-powered changelog with ".concat(chalk_1.default.bold(provider)).concat(model ? " using model ".concat(chalk_1.default.bold(model)) : '', ".")));
                                    rawContent = "# Changelog for ".concat(filePath || 'repository', "\n\n## Changes between ").concat(olderCommit.substring(0, 7), " and ").concat(newerCommit.substring(0, 7), "\n\n").concat(diff);
                                    if (outputFile) {
                                        console.error(chalk_1.default.red('Saving raw diff instead.'));
                                        fs.writeFileSync(outputFile, rawContent);
                                        console.log(chalk_1.default.green("Raw diff saved to ".concat(chalk_1.default.blue(outputFile))));
                                    }
                                    else {
                                        // Output to console if no file specified
                                        console.log(rawContent);
                                    }
                                }
                            }
                            catch (error) {
                                console.error(chalk_1.default.red('Error:'), chalk_1.default.red(error.message));
                                throw error;
                            }
                            return [2 /*return*/];
                        });
                    }); }, verbose)];
                case 1:
                    _a.sent();
                    return [2 /*return*/];
            }
        });
    });
}
function generateAIChangelog(filePath_1) {
    return __awaiter(this, arguments, void 0, function (filePath, provider, model, outputFile, verbose) {
        var _this = this;
        if (provider === void 0) { provider = 'gemini'; }
        if (verbose === void 0) { verbose = false; }
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, StepTimer.time("Generating AI changelog for ".concat(filePath ? "file: ".concat(filePath) : 'entire repository'), function () { return __awaiter(_this, void 0, void 0, function () {
                        var repoUrl, commitHashes, allDiffs, i, newerCommit, olderCommit, diff, target, aiPrompt, tempPath, command, changelogContent, rawContent, noChangesContent;
                        return __generator(this, function (_a) {
                            try {
                                // Always show this message, regardless of verbose setting
                                // Show repository URL or file path
                                if (filePath) {
                                    console.log(chalk_1.default.blue("Generating AI-powered changelog for file: ".concat(chalk_1.default.green(filePath))));
                                }
                                else {
                                    // Get repository URL
                                    try {
                                        repoUrl = runCommand('git remote get-url origin', { ignoreErrors: true }, false).trim();
                                        if (repoUrl) {
                                            console.log(chalk_1.default.blue("Generating AI-powered changelog for repository: ".concat(chalk_1.default.hex('#FF69B4')(repoUrl))));
                                        }
                                        else {
                                            console.log(chalk_1.default.blue("Generating AI-powered changelog for repository"));
                                        }
                                    }
                                    catch (e) {
                                        console.log(chalk_1.default.blue("Generating AI-powered changelog for repository"));
                                    }
                                }
                                commitHashes = getCommitHashes(filePath, verbose);
                                if (commitHashes.length === 0) {
                                    console.log(chalk_1.default.yellow('No commits found.'));
                                    return [2 /*return*/];
                                }
                                console.log(chalk_1.default.blue("Found ".concat(chalk_1.default.green(commitHashes.length.toString()), " commits")));
                                allDiffs = '';
                                // Process each pair of commits in reverse chronological order (newest to oldest)
                                for (i = 1; i < commitHashes.length; i++) {
                                    newerCommit = commitHashes[i - 1] // More recent commit
                                    ;
                                    olderCommit = commitHashes[i] // Older commit
                                    ;
                                    // Skip if either commit is undefined
                                    if (!olderCommit || !newerCommit) {
                                        continue;
                                    }
                                    diff = getDiffBetweenCommits(olderCommit, newerCommit, filePath, verbose);
                                    // Add diff header and content
                                    allDiffs += "\n\n# Diff between ".concat(olderCommit.substring(0, 7), " and ").concat(newerCommit.substring(0, 7), "\n\n");
                                    allDiffs += diff;
                                }
                                // If we have diffs, generate changelog with AI
                                if (allDiffs.trim()) {
                                    // Always show this message, regardless of verbose setting
                                    // Show provider and model information
                                    if (model) {
                                        console.log(chalk_1.default.blue("Generating comprehensive changelog with AI using ".concat(chalk_1.default.green(provider), " and model ").concat(chalk_1.default.green(model), "...")));
                                    }
                                    else {
                                        console.log(chalk_1.default.blue("Generating comprehensive changelog with AI using ".concat(chalk_1.default.green(provider), "...")));
                                    }
                                    target = filePath ? "file \"".concat(filePath, "\"") : 'entire repository';
                                    aiPrompt = "You are a senior software engineer tasked with documenting the complete revision history for the ".concat(target, ". Analyze the complete git commit history and provide a comprehensive changelog in markdown format.\n\nInstructions:\n1. Understand the overall purpose and evolution from the provided git history\n2. Identify key features that were added over time\n3. Note any major changes or refactoring that occurred\n4. Group changes by version or theme\n5. Document breaking changes, new features, bug fixes, and performance improvements\n6. Format your response as a well-structured changelog with proper headings and lists\n7. Focus on explaining WHAT changed rather than HOW it changed\n8. Be concise but thorough\n\nHere is the complete git commit history for analysis:\n\n").concat(allDiffs);
                                    tempPath = path.join(process.cwd(), "git_diff_combined_".concat(Date.now(), ".txt"));
                                    fs.writeFileSync(tempPath, aiPrompt);
                                    // Always show this message, regardless of verbose setting
                                    if (verbose) {
                                        console.log(chalk_1.default.blue("Combined diff file generated at: ".concat(tempPath)));
                                    }
                                    try {
                                        command = model ? "".concat(provider, " --model ").concat(model, " ").concat(provider === 'gemini' ? '-p' : '--prompt', " \"@").concat(tempPath, "\"") : "".concat(provider, " ").concat(provider === 'gemini' ? '-p' : '--prompt', " \"@").concat(tempPath, "\"");
                                        changelogContent = runCommand(command, { ignoreErrors: true }, verbose).trim();
                                        // Clean up temp file
                                        try {
                                            fs.unlinkSync(tempPath);
                                        }
                                        catch (error) {
                                            // Ignore cleanup errors
                                        }
                                        // Handle output - only save to file if outputFile is specified
                                        if (outputFile) {
                                            // If we got content, write to changelog file
                                            if (changelogContent && changelogContent.length > 20) {
                                                fs.writeFileSync(outputFile, changelogContent);
                                                console.log(chalk_1.default.green("Changelog successfully generated and saved to ".concat(chalk_1.default.blue(outputFile))));
                                            }
                                            else {
                                                console.log(chalk_1.default.yellow('AI response was too brief. Saving raw diffs instead.'));
                                                fs.writeFileSync(outputFile, "# Changelog for ".concat(filePath || 'repository', "\n").concat(allDiffs));
                                                console.log(chalk_1.default.green("Raw changelog saved to ".concat(chalk_1.default.blue(outputFile))));
                                            }
                                        }
                                        else {
                                            // Output to console if no file specified
                                            if (changelogContent && changelogContent.length > 20) {
                                                console.log(changelogContent);
                                            }
                                            else {
                                                console.log("# Changelog for ".concat(filePath || 'repository', "\n").concat(allDiffs));
                                            }
                                        }
                                    }
                                    catch (error) {
                                        // Clean up temp file
                                        try {
                                            fs.unlinkSync(tempPath);
                                        }
                                        catch (cleanupError) {
                                            // Ignore cleanup errors
                                        }
                                        // If the primary provider fails, handle output appropriately
                                        console.error(chalk_1.default.red("Failed to generate AI-powered changelog with ".concat(chalk_1.default.bold(provider)).concat(model ? " using model ".concat(chalk_1.default.bold(model)) : '', ".")));
                                        rawContent = "# Changelog for ".concat(filePath || 'repository', "\n").concat(allDiffs);
                                        if (outputFile) {
                                            console.error(chalk_1.default.red('Saving raw diffs instead.'));
                                            fs.writeFileSync(outputFile, rawContent);
                                            console.log(chalk_1.default.green("Raw changelog saved to ".concat(chalk_1.default.blue(outputFile))));
                                        }
                                        else {
                                            // Output to console if no file specified
                                            console.log(rawContent);
                                        }
                                    }
                                }
                                else {
                                    noChangesContent = "# Changelog for ".concat(filePath || 'repository', "\n\nNo changes found.");
                                    if (outputFile) {
                                        console.log(chalk_1.default.yellow('No changes to document.'));
                                        fs.writeFileSync(outputFile, noChangesContent);
                                    }
                                    else {
                                        // Output to console if no file specified
                                        console.log(noChangesContent);
                                    }
                                }
                                console.log(chalk_1.default.green('Changelog generation completed.'));
                            }
                            catch (error) {
                                console.error(chalk_1.default.red('Error:'), chalk_1.default.red(error.message));
                                throw error;
                            }
                            return [2 /*return*/];
                        });
                    }); }, verbose)];
                case 1:
                    _a.sent();
                    return [2 /*return*/];
            }
        });
    });
}
/**
 * Generates a changelog using git history
 * @param options - Configuration options
 * @returns Promise that resolves when the changelog is generated
 */
function changelog(options) {
    return __awaiter(this, void 0, void 0, function () {
        var filePath, outputFile, provider, model, verbose, commitHashes;
        var _this = this;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    filePath = options.file;
                    outputFile = options.output || undefined;
                    provider = options.provider || 'gemini';
                    model = options.model || (provider === 'gemini' ? 'gemini-2.5-flash' : '');
                    verbose = options.verbose || false;
                    commitHashes = getCommitHashes(filePath, verbose);
                    if (!options.last) return [3 /*break*/, 2];
                    return [4 /*yield*/, StepTimer.time("Processing last commit comparison", function () { return __awaiter(_this, void 0, void 0, function () {
                            var newerCommit, olderCommit, repoUrl, diff, finalContent, existingContent;
                            return __generator(this, function (_a) {
                                switch (_a.label) {
                                    case 0:
                                        if (commitHashes.length < 2) {
                                            console.log(chalk_1.default.yellow('At least two commits are required for comparison.'));
                                            return [2 /*return*/];
                                        }
                                        newerCommit = commitHashes[0];
                                        olderCommit = commitHashes[1];
                                        if (!options.ai) return [3 /*break*/, 2];
                                        return [4 /*yield*/, generateAIChangelogForCommits(olderCommit, newerCommit, filePath, provider, model, outputFile, verbose)];
                                    case 1:
                                        _a.sent();
                                        return [2 /*return*/];
                                    case 2:
                                        // Show repository URL or file path with commits on next line
                                        if (filePath) {
                                            console.log(chalk_1.default.blue("Comparing commits for file: ".concat(chalk_1.default.green(filePath))));
                                            console.log(chalk_1.default.blue("Commits: ".concat(chalk_1.default.green(olderCommit.substring(0, 7)), " and ").concat(chalk_1.default.green(newerCommit.substring(0, 7)))));
                                        }
                                        else {
                                            // Get repository URL
                                            try {
                                                repoUrl = runCommand('git remote get-url origin', { ignoreErrors: true }, false).trim();
                                                if (repoUrl) {
                                                    console.log(chalk_1.default.blue("Comparing commits for repository: ".concat(chalk_1.default.hex('#FF69B4')(repoUrl))));
                                                }
                                                else {
                                                    console.log(chalk_1.default.blue("Comparing commits for repository"));
                                                }
                                                console.log(chalk_1.default.blue("Commits: ".concat(chalk_1.default.green(olderCommit.substring(0, 7)), " and ").concat(chalk_1.default.green(newerCommit.substring(0, 7)))));
                                            }
                                            catch (e) {
                                                console.log(chalk_1.default.blue("Comparing commits for repository"));
                                                console.log(chalk_1.default.blue("Commits: ".concat(chalk_1.default.green(olderCommit.substring(0, 7)), " and ").concat(chalk_1.default.green(newerCommit.substring(0, 7)))));
                                            }
                                        }
                                        diff = getDiffBetweenCommits(olderCommit, newerCommit, filePath, verbose);
                                        // Handle output - only save to file if outputFile is specified
                                        if (outputFile) {
                                            finalContent = diff;
                                            if (fs.existsSync(outputFile)) {
                                                existingContent = fs.readFileSync(outputFile, 'utf8');
                                                finalContent = diff + '\n' + existingContent;
                                            }
                                            fs.writeFileSync(outputFile, finalContent);
                                            console.log(chalk_1.default.green("Diff prepended to ".concat(chalk_1.default.blue(outputFile))));
                                        }
                                        else {
                                            // If no output file specified, just print to console
                                            console.log(diff);
                                        }
                                        return [2 /*return*/];
                                }
                            });
                        }); }, verbose)];
                case 1:
                    _a.sent();
                    return [2 /*return*/];
                case 2:
                    if (!options.ai) return [3 /*break*/, 4];
                    return [4 /*yield*/, generateAIChangelog(filePath, provider, model, outputFile, verbose)];
                case 3:
                    _a.sent();
                    return [3 /*break*/, 6];
                case 4: return [4 /*yield*/, StepTimer.time("Processing standard changelog generation", function () { return __awaiter(_this, void 0, void 0, function () {
                        var allDiffs, i, newerCommit, olderCommit, diff;
                        return __generator(this, function (_a) {
                            if (commitHashes.length === 0) {
                                console.log(chalk_1.default.yellow('No commits found.'));
                                return [2 /*return*/];
                            }
                            console.log(chalk_1.default.blue("Found ".concat(chalk_1.default.green(commitHashes.length.toString()), " commits")));
                            allDiffs = '';
                            // Process each pair of commits in reverse chronological order (newest to oldest)
                            for (i = 1; i < commitHashes.length; i++) {
                                newerCommit = commitHashes[i - 1] // More recent commit
                                ;
                                olderCommit = commitHashes[i] // Older commit
                                ;
                                // Skip if either commit is undefined
                                if (!olderCommit || !newerCommit) {
                                    continue;
                                }
                                if (verbose) {
                                    console.log(chalk_1.default.blue("\n# Diff between ".concat(chalk_1.default.green(olderCommit.substring(0, 7)), " and ").concat(chalk_1.default.green(newerCommit.substring(0, 7)), "\n")));
                                }
                                diff = getDiffBetweenCommits(olderCommit, newerCommit, filePath, verbose);
                                // Always show the diff, even if empty
                                console.log(diff);
                                allDiffs += "\n\n# Diff between ".concat(olderCommit.substring(0, 7), " and ").concat(newerCommit.substring(0, 7), "\n\n");
                                allDiffs += diff;
                            }
                            // Handle output - only save to file if outputFile is specified
                            if (outputFile) {
                                // For normal mode, we overwrite the file (not prepend)
                                fs.writeFileSync(outputFile, allDiffs);
                                console.log(chalk_1.default.green("All diffs saved to ".concat(chalk_1.default.blue(outputFile))));
                            }
                            else {
                                // Output all diffs to console
                                console.log(chalk_1.default.blue('\n\n=== ALL DIFFS CONCATENATED ==='));
                                console.log(allDiffs);
                            }
                            return [2 /*return*/];
                        });
                    }); }, verbose)];
                case 5:
                    _a.sent();
                    _a.label = 6;
                case 6: return [2 /*return*/];
            }
        });
    });
}
function main() {
    return __awaiter(this, void 0, void 0, function () {
        var program;
        var _this = this;
        return __generator(this, function (_a) {
            program = new commander_1.Command();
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
                .action(function (filePath, options) { return __awaiter(_this, void 0, void 0, function () {
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: 
                        // Call the exported function with the options
                        return [4 /*yield*/, changelog({
                                file: filePath,
                                ai: options.ai,
                                provider: options.provider,
                                model: options.model,
                                output: options.output,
                                last: options.last,
                                verbose: options.verbose
                            })];
                        case 1:
                            // Call the exported function with the options
                            _a.sent();
                            return [2 /*return*/];
                    }
                });
            }); });
            program.parse();
            return [2 /*return*/];
        });
    });
}
// Execute main function if this file is run directly
if (typeof require !== 'undefined' && require.main === module) {
    main().catch(console.error);
}
