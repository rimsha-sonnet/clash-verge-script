# AGENTS.md

## 仓库概览

本仓库用于维护 **Mihomo / Clash Verge Rev** 的 JavaScript 扩展脚本（当前文件为 `扩展脚本-优化版.js`）。仓库没有包管理器、构建脚本或自动化测试框架。

## 核心契约

- 扩展脚本通过入口函数 `main(config)` 接收客户端解析后的订阅配置对象，修改后返回 `config`。
- 当前脚本**仅**在 `config["rules"]` 最前面前置 Claude / Datadog 的 `REJECT` 拦截规则（并对前置列表与原 `config["rules"]` 去重，确保拦截规则始终位于最前），**不**覆盖或修改 `dns`、`proxy-groups`、`rule-providers`、`proxies` 或 `proxy-providers`。
- 保持纯标准 JavaScript（兼容客户端内嵌 JS 引擎，如 QuickJS / Boa），不要引入 Node.js 内置模块、npm 包或文件系统/网络调用。
- 禁止在仓库文件中写入真实订阅 URL、节点密码、密钥或其他个人隐私配置。

## 修改约定

### 拦截规则与兼容性

- **拦截规则红线**：未经用户明确要求，不要删减、放宽或移动前置的 `REJECT` 安全/拦截规则；新增或修改 IP CIDR / ASN 前先核对官方来源。
- **Geo 数据库与 `no-resolve`**：不要在未确认 `GeoLite2-ASN.mmdb` 可用且不报错前将 `ENABLE_ASN_RULE` 改为 `true`；`IP-CIDR`、`IP-CIDR6`、`IP-ASN` 规则默认保留 `no-resolve`，避免在 `fake-ip` 模式下触发不必要的 DNS 解析（如需去掉，必须说明影响）。
- **保持原订阅字段不变**：不要在未明确要求时重新引入对 `dns`、`proxy-groups`、`rule-providers` 或 `proxy.udp` 的修改。

### JavaScript 防御性编码

- 不要假定 `main(config)` 的输入一定完整：校验 `config` 为非空非数组对象，处理 `config["rules"]` 缺失、`null`（YAML 空值）或非数组的情况（使用 `Array.isArray(...)`）。
- 保持模块级常量不被运行期就地污染（如需按次修改，先做拷贝）。
- 保持最小改动原则，不要在未要求时重构结构或批量改动注释风格。

## 验证方式

每次修改脚本后，至少执行：

1. **语法检查**：
   ```sh
   node --check 扩展脚本-优化版.js
   ```
2. **模拟运行检查（Dry Run）**：用临时 `node` 脚本加载 `main(config)`（不要向仓库遗留测试垃圾文件），至少验证以下输入：
   - 原配置包含 `dns`、`proxy-groups`、`rule-providers`、`proxies`、`rules` 时，除 `rules` 外均原样保留（且不添加 `proxy.udp`）
   - 原 `rules` 已包含重复拦截规则（如位于 `MATCH` 之后）时，最终去重且拦截规则位于最前
   - `rules` 缺失、`rules: null` 或非数组时正常返回仅含前置拦截规则的 `rules`
   - `main(null)` / `main([])` 抛出预期错误
   - 输出中无重复规则，前置 `REJECT` 规则位于 `config["rules"]` 最前
   - 多次调用 `main()` 并修改输出数组不会污染模块级常量
3. **语义与客户端核对**：涉及 Mihomo 规则语法或启用 `IP-ASN` 时，核对 Mihomo 文档，并提醒用户在目标客户端重新载入配置确认无报错。

## 沟通与文档

- 使用中文沟通与编写注释，保持与现有脚本一致。
- 若分析发现额外问题但超出本次请求范围，先向用户说明，待确认后再改。
