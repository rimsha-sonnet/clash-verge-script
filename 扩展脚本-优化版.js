// Claude / Datadog 拦截规则（按 Mihomo 规范使用 DOMAIN / DOMAIN-SUFFIX / IP-CIDR / IP-CIDR6）
const ENABLE_ASN_RULE = false; // 确认 ASN 数据库可用且不报错后再改为 true
const claudeAndDatadogRejectRules = [
  "DOMAIN,browser-intake-us5-datadoghq.com,REJECT",
  "DOMAIN,http-intake.logs.us5.datadoghq.com,REJECT",
  "DOMAIN-SUFFIX,anthropic.com,REJECT",
  "DOMAIN-SUFFIX,claude.ai,REJECT",
  "DOMAIN-SUFFIX,claude.app,REJECT",
  "DOMAIN-SUFFIX,claude.com,REJECT",
  "DOMAIN-SUFFIX,claudemcpcontent.com,REJECT",
  "DOMAIN-SUFFIX,claudeusercontent.com,REJECT",
  "IP-CIDR,160.79.104.0/23,REJECT,no-resolve",
  "IP-CIDR,153.61.224.0/22,REJECT,no-resolve",
  "IP-CIDR6,2607:6bc0::/48,REJECT,no-resolve"
];
const asnRejectRule = "IP-ASN,399358,REJECT,no-resolve";

// 程序入口
function main(config) {
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    throw new Error("配置文件格式无效");
  }

  // 构建并去重前置拦截规则
  const prependRules = [...claudeAndDatadogRejectRules];
  if (ENABLE_ASN_RULE) {
    prependRules.push(asnRejectRule);
  }
  const seen = new Set();
  const uniquePrepended = prependRules.filter((r) => {
    if (seen.has(r)) return false;
    seen.add(r);
    return true;
  });

  // 保留原配置 rules，去重后将拦截规则前置到最前面
  const existingRules = Array.isArray(config["rules"]) ? config["rules"] : [];
  const prependSet = new Set(uniquePrepended);
  const remainingRules = existingRules.filter((r) => !prependSet.has(r));
  config["rules"] = [...uniquePrepended, ...remainingRules];

  // 返回修改后的配置
  return config;
}
