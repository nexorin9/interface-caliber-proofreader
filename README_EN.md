# Interface Field Calibration Discrepancy Manual Generator

CLI tool that compares two sets of interface message samples (JSON/XML/CSV), automatically identifies field calibration differences, and outputs a **"Field Calibration Discrepancy Comparison Table"** + **"Correction and Alignment Manual"** (written in board game instruction style, step-by-step guide for alignment). Reduces coordination costs for the IT department during meetings.

## Features

- **Multi-format support**: Automatic recognition and parsing of JSON, XML, CSV
- **Smart field name matching**: Levenshtein distance + Jaro-Winkler similarity + NHC standard mapping table
- **Three-layer discrepancy report**: Field name differences → Data type differences → Sample value/enum value differences
- **Semantic grouping**: Displays discrepancies grouped by Patient ID, Order, Lab test groups, etc.
- **LLM-assisted manual generation**: Optional call to OpenAI/Claude for "Correction and Alignment Manual"
- **Graceful degradation**: Outputs structured discrepancy report without API Key
- **Board game instruction style**: Outputs step-by-step operation guide, follow to align

## Tech Stack

- TypeScript / Node.js
- No Python dependencies

## Installation

```bash
npm install -g
```

Or use npx:

```bash
npx icp compare --file1 systemA.json --file2 systemB.xml
```

## Usage

### Basic Command

```bash
icp compare --file1 <fileA> --file2 <fileB>
```

### Options

| Option | Description |
|--------|-------------|
| `--file1 <path>` | First interface file (supports JSON/XML/CSV) |
| `--file2 <path>` | Second interface file |
| `--format [json\|xml\|csv]` | Specify format (optional, auto-detect) |
| `--output <dir>` | Output directory (default current directory) |
| `--llm [openai\|anthropic\|none]` | LLM backend (default none) |
| `--api-key <key>` | API Key |
| `--verbose` | Verbose output mode |

### Examples

```bash
# Compare two JSON files
icp compare --file1 data/systemA.json --file2 data/systemB.json

# Compare JSON and XML, use OpenAI to generate manual
icp compare --file1 systemA.json --file2 systemB.xml --llm openai --api-key sk-xxx

# Output to specified directory
icp compare --file1 a.json --file2 b.xml --output ./reports
```

## Output Files

1. **Field Calibration Discrepancy Comparison Table** (`field-diff-report.md` / `.csv`)
   - Table format showing field name, data type, sample value differences
   - Grouped by severity (critical / warning / info)

2. **Correction and Alignment Manual** (Markdown/PDF)
   - Step-by-step operation guide
   - Each step includes: operation, goal, precautions

## Workflow

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  Read FileA │ -> │  Read FileB │ -> │ Diff Compare│ -> │ Generate   │
└─────────────┘    └─────────────┘    └─────────────┘    │  Report     │
                                                        └─────────────┘
                                              ↓
                                      ┌─────────────┐
                                      │ LLM Manual  │
                                      │ Generation  │
                                      └─────────────┘
```

## Use Cases

- **Multi-campus HIS integration**: Interface field inconsistencies across different campus HIS systems
- **HIS and EMR reconciliation**: Main data field calibration difference localization
- **Medical insurance interface reconciliation**: Settlement data vs. uploaded data calibration verification
- **System upgrade/migration**: Old and new system interface field comparison

---

## Support the Author

If you find this project helpful, feel free to buy me a coffee! ☕

![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| Chain | Address |
|-------|---------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |
