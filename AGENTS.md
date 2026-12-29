# AGENTS.md

## 仓库概览

本仓库用于维护 **Mihomo / Clash Verge Rev** 的 JavaScript 扩展脚本（当前文件为 `扩展脚本-优化版.js`）。仓库没有包管理器、构建脚本或自动化测试框架。

## 核心契约

- 扩展脚本通过入口函数 `main(config)` 接收客户端解析后的订阅配置对象，修改后返回 `config`。
- 当前脚本会覆盖 `config["dns"]`、`config["proxy-groups"]`、`config["rule-providers"]` 和 `config["rules"]`，并在规则最前面前置 Claude / Datadog 拦截规则。
- 保持纯标准 JavaScript（兼容客户端内嵌 JS 引擎，如 QuickJS / Boa），不要引入 Node.js 内置模块、npm 包或文件系统/网络调用。
- 禁止在仓库文件中写入真实订阅 URL、节点密码、密钥或其他个人隐私配置。

## 修改约定

### 规则与代理组

- **规则顺序**：自定义/硬拦截规则 > 专项分流（如 `YouTube`、`AI`、`Netflix`）> 泛域名规则（如 `google.com`、`proxy`、`gfw`、`tld-not-cn`）> `direct` / `lancidr` / `cncidr` / `GEOSITE,CN` / `GEOIP` > `MATCH`。避免让宽泛域名规则提前遮蔽专项规则。
- **引用一致性**：新增、删除或重命名代理组时，同步检查 `rules` 中所有目标组名，避免悬空引用或未使用的死组；新增 `rule-providers` 键名时必须有对应的 `RULE-SET` 引用。
- **过滤方式**：过滤机场信息节点（如官网、套餐、流量、异常、剩余）优先使用 Mihomo 原生 `exclude-filter`，保持各 `include-all: true` 组行为一致；注意 Mihomo 中反引号 `` ` `` 是多正则分隔符，不要在正则中误用。
- **拦截规则红线**：未经用户明确要求，不要删减、放宽或移动前置的 `REJECT` 安全/拦截规则；新增或修改 IP CIDR / ASN 前先核对官方来源。

### DNS 与 Geo 数据库

- 保持 `respect-rules: true` 与 `proxy-server-nameserver` 成对配置，并保持 `prefer-h3: false`，避免引导死锁或循环。
- 启用或依赖 `geosite:` / `GEOSITE` / `IP-ASN` 时，必须确认并注明运行环境所需的数据库文件（如 `geosite.dat`、`GeoLite2-ASN.mmdb`）；不要在未确认数据库可用前将 `ENABLE_ASN_RULE` 改为 `true`。
- `IP-CIDR`、`IP-CIDR6`、`IP-ASN` 规则默认保留 `no-resolve`，避免在 `fake-ip` 模式下触发不必要的 DNS 解析；如需去掉，必须说明影响。

### JavaScript 防御性编码

- 处理订阅输入时同时考虑 `proxies` 与 `proxy-providers` 两种来源，并防范 YAML 空字段解析为 `null` 的情况（`typeof null === "object"`）以及非数组值（使用 `Array.isArray(...)`）。
- 避免将未知的 `main(config)` 输入直接假定为完整对象；保持模块级常量不被运行期就地污染（如需按次修改，先做拷贝）。
- 保持最小改动原则：不要在用户未要求时顺手改动中文组名、重构全部规则结构或批量替换外部 CDN 地址。

## 验证方式

每次修改脚本后，至少执行：

1. **语法检查**：
   ```sh
   node --check 扩展脚本-优化版.js
   ```
2. **模拟运行检查（Dry Run）**：用临时 `node` 脚本加载 `main(config)`（不要向仓库遗留测试垃圾文件），至少验证以下输入：
   - 含 `proxies` 数组、`proxy-providers` 缺失
   - `proxies` 为空且 `proxy-providers` 非空
   - `proxy-providers: null`（YAML 空值）
   - 输出中所有 `proxy-groups` 名称唯一
   - 所有 `RULE-SET,<name>,...` 的 `<name>` 都存在于 `rule-providers`
   - 所有规则目标都是内置策略（`DIRECT`、`REJECT`、`REJECT-DROP`、`PASS` 等）或已定义的代理组
   - 确认前置 `REJECT` 规则位于 `config["rules"]` 最前且未重复
3. **语义与客户端核对**：涉及 Mihomo 字段、正则、DNS 策略或规则集格式（如 `.mrs`）改动时，核对 Mihomo 文档，并提醒用户在目标客户端重新载入配置确认无报错。

## 沟通与文档

- 使用中文沟通与编写注释，保持与现有脚本一致。
- 若分析发现额外问题但超出本次请求范围，先向用户说明，待确认后再改。
