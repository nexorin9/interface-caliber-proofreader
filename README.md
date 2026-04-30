# 接口字段口径勘误说明书生成器

CLI工具，输入两套接口报文样本（JSON/XML/CSV），自动比对字段口径差异，输出**「字段口径差异对照表」** + **「勘误与对齐说明书」**（配桌游说明书写法，一步一步照做即可对齐）。减少信息科开会协调成本。

## 功能特性

- **多格式支持**：JSON、XML、CSV 自动识别与解析
- **字段名智能匹配**：Levenshtein 距离 + Jaro-Winkler 相似度 + 卫健委标准映射表
- **三层差异报告**：字段名差异 → 数据类型差异 → 示例值/枚举值差异
- **语义分组**：按患者ID组、医嘱组、检验组等语义分组呈现差异
- **LLM 辅助说明书**：可选调用 OpenAI/Claude 生成「勘误与对齐说明书」
- **降级支持**：无 API Key 时仅输出结构化差异报告
- **桌游说明书写法**：输出步骤式操作指南，照做即可对齐

## 技术栈

- TypeScript / Node.js
- 无 Python 依赖

## 安装

```bash
npm install -g
```

或使用 npx：

```bash
npx icp compare --file1 systemA.json --file2 systemB.xml
```

## 使用方法

### 基础命令

```bash
icp compare --file1 <文件A> --file2 <文件B>
```

### 选项

| 选项 | 说明 |
|------|------|
| `--file1 <path>` | 第一个接口文件（支持 JSON/XML/CSV） |
| `--file2 <path>` | 第二个接口文件 |
| `--format [json\|xml\|csv]` | 指定格式（可选，自动识别） |
| `--output <dir>` | 输出目录（默认当前目录） |
| `--llm [openai\|anthropic\|none]` | LLM 后端（默认 none） |
| `--api-key <key>` | API Key |
| `--verbose` | 详细输出模式 |

### 示例

```bash
# 比对两个 JSON 文件
icp compare --file1 data/systemA.json --file2 data/systemB.json

# 比对 JSON 和 XML，使用 OpenAI 生成说明书
icp compare --file1 systemA.json --file2 systemB.xml --llm openai --api-key sk-xxx

# 输出到指定目录
icp compare --file1 a.json --file2 b.xml --output ./reports
```

## 输出文件

1. **字段口径差异对照表** (`field-diff-report.md` / `.csv`)
   - 表格形式呈现字段名、数据类型、示例值差异
   - 按严重程度分组（critical / warning / info）

2. **勘误与对齐说明书** (Markdown/PDF)
   - 步骤式操作指南
   - 每步包含：操作、目标、注意事项

## 工作流程

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  读取文件A  │ -> │  读取文件B  │ -> │  差异对比   │ -> │  生成报告   │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
                                              ↓
                                      ┌─────────────┐
                                      │ LLM说明书生成│
                                      └─────────────┘
```

## 应用场景

- **多院区HIS对接**：不同院区HIS系统接口字段不一致
- **HIS与电子病历对账**：主数据字段口径差异定位
- **医保接口对账**：结算数据与上传数据口径核查
- **系统升级迁移**：旧系统与新系统接口字段比对

---

## 支持作者

如果您觉得这个项目对您有帮助，欢迎打赏支持！
Wechat:gdgdmp
![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| 币种 | 地址 |
|------|------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |