#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.changelog = void 0;
// Re-export the changelog function from the bin module
var changelog_1 = require("./bin/changelog");
Object.defineProperty(exports, "changelog", { enumerable: true, get: function () { return changelog_1.changelog; } });
