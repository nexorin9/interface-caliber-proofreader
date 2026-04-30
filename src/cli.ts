#!/usr/bin/env node

import { Command } from 'commander';
import { compare } from './commands/compare.js';

const program = new Command();

program
  .name('icp')
  .description('接口字段口径勘误说明书生成器 - CLI工具，输入两套接口报文样本（JSON/XML/CSV），自动比对字段口径差异，输出「字段口径差异对照表」+「勘误与对齐说明书」')
  .version('1.0.0');

// Global options
program
  .option('--llm <provider>', 'LLM provider: openai, anthropic, or none', 'none')
  .option('--api-key <key>', 'API key for LLM provider')
  .option('-o, --output <dir>', 'Output directory for reports', './output')
  .option('-v, --verbose', 'Verbose output mode');

// Compare subcommand
program
  .command('compare')
  .description('比对两个接口报文文件的字段口径差异')
  .requiredOption('--file1 <path>', '第一个接口文件路径（系统A）')
  .requiredOption('--file2 <path>', '第二个接口文件路径（系统B）')
  .option('--format <type>', '指定文件格式: json, xml, csv (自动检测，可忽略)')
  .option('--llm <provider>', 'LLM provider: openai, anthropic, or none (覆盖全局)')
  .option('--api-key <key>', 'API key for LLM (覆盖全局)')
  .option('-o, --output <dir>', 'Output directory (覆盖全局)')
  .option('-v, --verbose', 'Verbose output (覆盖全局)')
  .action(compare);

program.parse();
