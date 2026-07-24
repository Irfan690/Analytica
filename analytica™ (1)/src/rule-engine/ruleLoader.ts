export interface ParsedRuleLibrary {
  rules: any[];
  troubleshooting_rules: any[];
  [key: string]: any;
}

/**
 * Reads the embedded/loaded rule library JSON and validates it has the expected top-level shape
 * (rules array, troubleshooting_rules array) before use, throwing a clear error if the shape is wrong.
 */
export function validateAndParseRuleLibrary(input: string | unknown): ParsedRuleLibrary {
  let parsed: any;
  if (typeof input === 'string') {
    try {
      parsed = JSON.parse(input);
    } catch (e: any) {
      throw new Error(`Rule Library JSON parse error: ${e.message}`);
    }
  } else {
    parsed = input;
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error("Invalid Rule Library: Expected a valid JSON object.");
  }

  if (!Array.isArray(parsed.rules)) {
    throw new Error("Invalid Rule Library: Missing required top-level 'rules' array.");
  }

  if (!Array.isArray(parsed.troubleshooting_rules)) {
    throw new Error("Invalid Rule Library: Missing required top-level 'troubleshooting_rules' array.");
  }

  const normalizedRules = parsed.rules.map((r: any) => ({
    ...r,
    evidence_tier: r.evidence_tier !== undefined ? r.evidence_tier : 3,
    derived_from_edition_year: r.derived_from_edition_year || "2020-2024",
    status: r.status || "current"
  }));

  return {
    ...parsed,
    rules: normalizedRules,
    troubleshooting_rules: parsed.troubleshooting_rules
  };
}
