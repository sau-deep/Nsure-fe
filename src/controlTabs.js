// Each leaf lists the alternative permissions accepted by its read endpoint.
// Empty permission lists are staff resources. The workspace route remains separately gated.
const groups = [
  ["underwriting", "Underwriting", [
    ["overrides", "Overrides", "READ_UNDERWRITING"],
    ["authority", "Authority", "READ_UNDERWRITING"],
  ]],
  ["servicing", "Servicing", [
    ["corrections", "Corrections", "READ_SERVICING"],
    ["rules", "Benefit rule changes", "READ_SERVICING"],
    ["dependants", "Dependant rules", "READ_SERVICING"],
  ]],
  ["products", "Product controls", [
    ["signoffs", "Release sign-offs", "READ_PRODUCT"],
    ["formulas", "Formulas", "READ_PRODUCT"],
    ["price", "Discounts, fees, taxes", "READ_PRODUCT"],
    ["traces", "Calculation traces", "READ_RATE_TABLE"],
    ["vectors", "Golden vectors", "READ_RATE_TABLE"],
    ["settings", "Settings catalogue", "READ_PRODUCT"],
  ]],
  ["claims", "Claims & group", [
    ["limits", "Per-event limits", "READ_PRODUCT"],
    ["income", "Income instalments", "READ_SCHEME"],
    ["rehab", "Rehabilitation", "READ_SCHEME"],
    ["fraud", "Hand-offs", "READ_SERVICE_CASE"],
  ]],
  ["distribution", "Distribution", [
    ["bands", "Commission bands", "READ_DISTRIBUTION"],
    ["persistency", "Persistency", "READ_DISTRIBUTION"],
    ["recon", "Reconciliation", "READ_DISTRIBUTION"],
  ]],
  ["payments", "Payment details", null, "READ_FINANCE"],
  ["documents", "Documents & OCR", [
    ["extract", "OCR", "RELEASE_DOCUMENT", "ASSESS_CLAIM", "UPDATE_CUSTOMER", "UNDERWRITE_APPLICATION"],
    ["sign", "E-signature", "READ_POLICY"],
  ]],
  ["integration", "Integration", [
    ["mappings", "Mapping versions", "READ_INTEGRATION"],
    ["messages", "Mock messages", "READ_INTEGRATION"],
    ["webhooks", "Mock partner webhooks", "READ_INTEGRATION"],
  ]],
  ["investments", "Investments", null, "READ_POLICY"],
  ["ai", "AI assistants", null, "READ_AUDIT", "READ_REPORT"],
  ["data", "Data & exit", [
    ["ifrs", "IFRS 17", "READ_REPORT"],
    ["exit", "Exit export", "MANAGE_INTEGRATION"],
    ["cessions", "Member cessions", "READ_REINSURANCE"],
  ]],
  ["decisions", "Decisions D01–D18", [
    ["decisions", "D01–D18"],
    ["partials", "164 partials"],
    ["promote", "This service", "READ_INTEGRATION"],
    ["opening", "Opening balances", "MIGRATE_DATA"],
  ]],
];

export function visibleControls(allowed) {
  const visible = ([, , ...codes]) => !codes.length || codes.some(allowed);
  return groups.flatMap(([id, label, children, ...codes]) => {
    if (!children) return visible([id, label, ...codes]) ? [[id, label, []]] : [];
    const items = children.filter(visible);
    return items.length ? [[id, label, items]] : [];
  });
}

export function selectedControl(items, selected) {
  return items.find(([key]) => key === selected) || items[0];
}
