export interface PropertyConditions {
  ionization_type?: string | null;
  pka_min?: number | null;
  pka_max?: number | null;
  logp_min?: number | null;
  logp_max?: number | null;
  bcs_class?: string | null;
  functional_group_class?: string | null;
  mw_min?: number | null;
  mw_max?: number | null;
  [key: string]: any;
}

export interface Rule {
  id?: string;
  rule_id?: string;
  confidence?: string;
  support_n?: number;
  evidence_tier?: number;
  mechanism?: string;
  parameter_tendency?: any;
  property_conditions?: PropertyConditions;
  [key: string]: any;
}

export interface CompoundDescriptor {
  name?: string;
  ionization_type?: string;
  pka?: number | null;
  logp?: number | null;
  mw?: number | null;
  bcs_class?: string;
  functional_group_class?: string;
  [key: string]: any;
}

/**
 * Pure property_conditions matching logic (ionization type, pKa/LogP range checks,
 * BCS class, functional group class, and MW bounds).
 */
export function matchesPropertyConditions(
  rule: Rule,
  compound: CompoundDescriptor,
  normalizeFn?: (term: string, category?: string) => string
): boolean {
  const conds = rule.property_conditions || {};
  let isMatch = true;

  // 1. Verify Ionization Type
  if (conds.ionization_type && conds.ionization_type !== compound.ionization_type) {
    isMatch = false;
  }

  // 2. Verify pKa bounds if rule defines them and compound has pKa
  if (isMatch && compound.pka !== null && compound.pka !== undefined) {
    if (conds.pka_min !== null && conds.pka_min !== undefined && compound.pka < conds.pka_min) {
      isMatch = false;
    }
    if (conds.pka_max !== null && conds.pka_max !== undefined && compound.pka > conds.pka_max) {
      isMatch = false;
    }
  }

  // 3. Verify LogP bounds if rule defines them and compound has LogP
  if (isMatch && compound.logp !== null && compound.logp !== undefined) {
    if (conds.logp_min !== null && conds.logp_min !== undefined && compound.logp < conds.logp_min) {
      isMatch = false;
    }
    if (conds.logp_max !== null && conds.logp_max !== undefined && compound.logp > conds.logp_max) {
      isMatch = false;
    }
  }

  // 4. Verify BCS Class
  if (isMatch && conds.bcs_class && conds.bcs_class !== compound.bcs_class) {
    isMatch = false;
  }

  // 5. Verify Functional Group Class (Using Controlled Vocabulary Normalization Layer if available)
  if (isMatch && conds.functional_group_class) {
    let ruleFgNorm = conds.functional_group_class;
    let compFgNorm = compound.functional_group_class || '';
    if (typeof normalizeFn === 'function') {
      ruleFgNorm = normalizeFn(conds.functional_group_class, 'functional_group_class');
      compFgNorm = normalizeFn(compound.functional_group_class || '', 'functional_group_class');
    } else {
      ruleFgNorm = ruleFgNorm.toLowerCase();
      compFgNorm = compFgNorm.toLowerCase();
    }
    if (ruleFgNorm !== compFgNorm) {
      isMatch = false;
    }
  }

  // 6. Verify Molecular Weight
  if (isMatch && compound.mw !== null && compound.mw !== undefined) {
    if (conds.mw_min !== null && conds.mw_min !== undefined && compound.mw < conds.mw_min) {
      isMatch = false;
    }
    if (conds.mw_max !== null && conds.mw_max !== undefined && compound.mw > conds.mw_max) {
      isMatch = false;
    }
  }

  return isMatch;
}
