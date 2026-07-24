export interface Compound {
  name: string;
  ionization_type: string;
  pka?: number | null;
  logp?: number | null;
  mw?: number | null;
  bcs_class?: string | null;
  functional_group_class?: string | null;
}

export interface DesignSpace {
  purpose?: string | null;
  dosage_form?: string | null;
  excipient?: string | null;
}

export interface MatchedRule {
  id?: string;
  confidence?: string;
  support_n?: number;
  mechanism?: string;
  parameter_tendency?: {
    column_chemistry_code?: string;
    mobile_phase_ph?: string;
    buffer_type?: string;
    elution_mode?: string;
    detection_wavelength_nm?: string;
  };
}

export function buildCompoundSummary(compList: Compound[]): string {
  let summary = `Target Mixture / Analyte Profile(s):\n`;
  compList.forEach((comp, idx) => {
    summary += `
          API Component #${idx + 1}: ${comp.name}
          - Ionization Type: ${comp.ionization_type}
          - pKa 1: ${comp.pka !== null && comp.pka !== undefined ? comp.pka : 'N/A'}
          - LogP / LogD: ${comp.logp !== null && comp.logp !== undefined ? comp.logp : 'N/A'}
          - Molecular Weight: ${comp.mw !== null && comp.mw !== undefined ? comp.mw + ' g/mol' : 'N/A'}
          - BCS Class: ${comp.bcs_class || 'N/A'}
          - Functional Group: ${comp.functional_group_class || 'N/A'}
          `;
  });
  return summary;
}

export function buildKineticSuggestionsText(compList: Compound[]): string {
  const hasLargeMw = compList.some(c => c.mw !== null && c.mw !== undefined && c.mw >= 1000);
  let text = "\nPre-Calculated Van Deemter Equation Kinetic Modeling Recommendations for this Mixture:\n";
  const dps = [1.8, 2.7, 3.5, 5.0];
  dps.forEach(dp => {
    const A = 2.0 * 0.95 * dp;
    const B = 22.5;
    let csFactor = (dp === 2.7) ? 0.65 : 1.0;
    let massTransferMultiplier = hasLargeMw ? 3.0 : 1.0;
    const C = (0.052 * (dp * dp) * csFactor / 2.2) * massTransferMultiplier;
    
    const u_opt = Math.sqrt(B/C);
    const H_min = A + 2 * Math.sqrt(B * C);
    
    const flow_opt_2_1 = (u_opt * (Math.PI * (2.1/2)*(2.1/2)) * 60) / 1000;
    const flow_opt_4_6 = (u_opt * (Math.PI * (4.6/2)*(4.6/2)) * 60) / 1000;
    
    const N_150 = Math.round((150 * 1000) / H_min);
    const N_100 = Math.round((100 * 1000) / H_min);
    
    text += `
          For Stationary Phase Particle Size dp = ${dp} µm${dp === 2.7 ? ' (Core-Shell technology)' : ''}:
          - Eddy Diffusion (A-term): ${A.toFixed(2)} µm
          - Longitudinal Diffusion (B-term coefficient): ${B.toFixed(1)} µm*mm/s
          - Mass Transfer Resistance (C-term coefficient): ${C.toFixed(5)} µm/(mm/s)
          - Optimal Mobile Phase Linear Velocity (u_opt): ${u_opt.toFixed(2)} mm/s
          - Minimum Height Equivalent to a Theoretical Plate (H_min): ${H_min.toFixed(2)} µm
          - Calculated Optimal Flow Rates:
             * on a 2.1 mm I.D. column: ${flow_opt_2_1.toFixed(2)} mL/min
             * on a 4.6 mm I.D. column: ${flow_opt_4_6.toFixed(2)} mL/min
          - Theoretical Plate Capacity:
             * N for a 100 mm column: ${N_100.toLocaleString()} plates
             * N for a 150 mm column: ${N_150.toLocaleString()} plates
          `;
  });
  return text;
}

export function buildMatchedRulesSummary(matchedRules: MatchedRule[]): string {
  return matchedRules.map((rule, idx) => `
          Matched Rule #${idx + 1} (Confidence: ${rule.confidence}, Support Monograph N: ${rule.support_n}):
          - Target Chemistry/Column: ${rule.parameter_tendency ? rule.parameter_tendency.column_chemistry_code : 'N/A'}
          - Mobile Phase pH: ${rule.parameter_tendency ? rule.parameter_tendency.mobile_phase_ph : 'N/A'}
          - Mobile Phase Buffer: ${rule.parameter_tendency ? rule.parameter_tendency.buffer_type : 'N/A'}
          - Elution: ${rule.parameter_tendency ? rule.parameter_tendency.elution_mode : 'N/A'}
          - Wavelength: ${rule.parameter_tendency ? rule.parameter_tendency.detection_wavelength_nm : 'N/A'}
          - Mechanism: ${rule.mechanism || 'N/A'}
        `).join('\n');
}

export function buildMultiComponentDirectives(compList: Compound[]): string {
  if (compList.length < 2) return "";
  return `
          ========================================================================
          CRITICAL MULTI-COMPONENT METHOD DEVELOPMENT PROTOCOL (MANDATORY)
          ========================================================================
          Because there are multiple APIs (${compList.length} APIs) in this mixture, you MUST strictly adhere to the following multi-component development protocol. You must NEVER optimize the method around only one component when multiple APIs are provided, even if one component is more novel, more potent, or listed first. Every parameter decision must explicitly state how it was evaluated against EVERY component, not just the most prominent one.

          STEP 1 — Individual profiling (mandatory, do this before anything else)
          For each API provided in the list above, you MUST produce its own physicochemical profile table detailing: ionization type, pKa(s), LogP/LogD, solubility, BCS class, UV chromophore/λmax, functional group, and known degradation pathways. Do not skip this step for any component, even a "well-known" one.

          STEP 2 — Joint pH strategy
          Compare the ionization types and pKa values across ALL components:
          - If ALL components are the same ionization type (all acidic, or all basic): apply the standard pKa ± 2 rule using the MOST EXTREME pKa in the group (i.e., the pKa that is hardest to suppress), so the chosen pH works for every component, not just the average case.
          - If components are MIXED acidic + basic (the common case): default to a LOW-pH compromise strategy, typically pH 2.0-3.0, or pKa-2 of the most acid-sensitive component. Justification: low pH suppresses ionization of the acidic component(s) for predictable retention, while it keeps basic component(s) reproducibly protonated -- this doesn't fully "suppress" the base's ionization in the classic retention sense, but it controls silanol-interaction tailing and gives reproducible, if reduced, retention. If a basic component's retention is inadequate at low pH, compensate with increased %organic or an ion-pairing reagent -- do NOT raise the pH to favor the base, since that sacrifices the acid's retention and predictability instead.
          - If a neutral/non-ionizable component is also present, note explicitly that pH has no direct effect on it and that its retention is governed by %organic/LogP alone -- it does not constrain the pH decision, but must still be checked for adequate retention/resolution at the chosen pH.
          - State explicitly: "pH selected as [X], compromise across: [component A reasoning], [component B reasoning], [component C reasoning]..."

          STEP 3 — Joint wavelength strategy
          Compare λmax across all components:
          - If all components have λmax within roughly 15-20 nm of each other, a single compromise wavelength is usually workable -- choose one that gives ADEQUATE (not necessarily maximal) absorbance for every component, verified against each one's chromophore, not just the strongest absorber.
          - If λmax values diverge significantly, recommend either: (a) a photodiode-array (PDA) detector with each analyte quantified at its own extracted optimal wavelength from the same chromatogram, or (b) dual/multi-wavelength UV detection if PDA is unavailable. Do NOT silently default to one component's optimal wavelength and ignore the others.

          STEP 4 — Joint elution mode decision
          Estimate the relative retention/polarity spread across all components using their LogP/LogD values and functional groups:
          - If the spread is narrow enough that all components would elute with reasonable, well-distributed capacity factors (k') under one isocratic condition, isocratic elution is acceptable.
          - If the spread is wide (e.g., one component is far more polar and one far more lipophilic -- the "general elution problem"), switch to gradient elution rather than forcing an isocratic compromise that will either crowd the polar components near the void or run the lipophilic component impractically long.

          STEP 5 — Column and diluent compromise
          - Column chemistry must be workable for every component's functional group profile (e.g., a fully end-capped C18 for a basic-amine + carboxylic-acid combination is usually fine; a zwitterionic component in the mix may require ion-pairing added to the same system rather than a totally different column).
          - Diluent must be checked against EVERY component's solubility profile, not just the least soluble or most soluble one -- flag if no single diluent adequately dissolves all components, and propose a mixed diluent system if needed.

          STEP 6 — Resolution risk matrix (mandatory for 2+ components)
          Build an explicit pairwise table in Section 4: every component vs. every other component, AND every component vs. its own major expected degradant(s). For each pair, state a qualitative co-elution risk (High/Medium/Low) based on similarity of pKa, LogP, and structural class -- components that are structurally or physicochemically similar to each other are higher risk and should be flagged as needing the tightest system suitability resolution criteria (typically Rs >= 2.0) specifically for that pair, not just a blanket criterion applied once.

          STEP 7 — Output format for multi-component requests
          Use the same 7-section MethodForge output structure, but:
          - Section 1 (Purpose and ATP): state the ATP for EACH component separately, plus the combined-method ATP (e.g., "simultaneous assay of Component A and Component B in a fixed-dose combination tablet"). Include the physicochemical profiles for each component here as well.
          - Section 3 (Critical parameters and risks): include the Step 2-5 compromise reasoning explicitly, not just a final parameter table.
          - Section 4 (Development plan): include the Step 6 resolution risk matrix as a table.
          - Section 5 (Control strategy): system suitability must specify resolution acceptance criteria for the specific highest-risk pair(s) identified in Step 6, in addition to standard system suitability parameters (tailing factor, theoretical plates, %RSD) for each individual peak.

          CONFLICT DIRECTIVE: If you find yourself writing a method that would only work well for one of the components, STOP and explicitly flag the conflict rather than silently choosing a winner -- present the trade-off to the user and ask which component's performance should be prioritized if no true compromise exists.
          `;
}

export function buildMethodForgePrompt(
  compList: Compound[],
  matchedRules: MatchedRule[],
  designSpace: DesignSpace
): string {
  let compoundSummary = buildCompoundSummary(compList);
  const kineticSuggestionsText = buildKineticSuggestionsText(compList);
  compoundSummary += kineticSuggestionsText;

  compoundSummary += `
          Method Development Intended Design Space & Matrix:
          - Intended Purpose: ${designSpace.purpose || 'N/A'}
          - Intended Dosage Form: ${designSpace.dosage_form || 'N/A'}
          - Excipient Matrix Consideration: ${designSpace.excipient || 'N/A'}
        `;

  const matchedRulesSummary = buildMatchedRulesSummary(matchedRules);
  const multiComponentDirectives = buildMultiComponentDirectives(compList);

  return `
          You are an elite, highly experienced pharmaceutical analytical chemist specializing in chromatographic method development.
          We have a new mixture or multicomponent product requiring a robust, validated chromatographic method. Its component attributes and intended design requirements are:
          ${compoundSummary}

          Based on a database of official compendial monographs (USP, EP, BP, JP), we have extracted the following matched generalized chromatographic prior rules:
          ${matchedRulesSummary}

          ${multiComponentDirectives}

          CRITICAL METHODOLOGY DIRECTIVE:
          Develop HPLC methods using first-principles physicochemical reasoning as your PRIMARY logic, with the rule library as a secondary cross-check -- never the other way around.
          Follow this mandatory process:
          1. Build the compound's physicochemical profile FIRST, independent of the rule library (ionization_type, pKa, LogP/LogD, BCS class, chromophore, functional_group_class, known degradation pathways).
          2. Check the profile against EVERY rule in the provided rules, computing genuine overlap against property_conditions. Collect every rule that matches, partially matches, or is closely adjacent.
          3. If matched rules conflict or point in different directions (e.g. contradictions field), surface both, state the mechanism-based reason to prefer one for THIS specific compound, and say so plainly.
          4. Weight every matched rule by its confidence (High: strong prior re-justified from first principles; Medium: directional input needing verification; Low / Open / Mixed Pattern: mention as open pattern, do not resolve ambiguity as settled).
          5. If a rule only PARTIALLY matches (e.g. right ionization type but pKa outside stated range), state "close to but outside the range of Rule X" rather than force-applying it.
          6. If NO rule matches, state plainly "no precedent in this library" and proceed on pure first-principles reasoning alone.
          7. Cite every rule used by its id (e.g. "per DESIGN-112") alongside a one-line reason it applies.

          EXPLICIT HIERARCHY OF EVIDENCE DIRECTIVE (MANDATORY WHEN SOURCES CONFLICT):
          Whenever information sources conflict or different choices emerge, apply and cite this explicit 5-tier precedence hierarchy in your output:
            Tier 1: Regulatory requirement specific to the target registration market (e.g. USP submission compendial requirement for that specific dosage form, where one exists, is binding).
            Tier 2: Other pharmacopoeias' analogous monographs (BP, EP, JP) -- useful corroborating/contrasting evidence, not binding unless required by market.
            Tier 3: Monograph-derived design rules in this library (mechanism + confidence + support_n) -- generalized chromatographic patterns.
            Tier 4: First-principles physicochemical reasoning -- used to justify new parameters when no compendial precedent exists, or to explain WHY a rule holds.
            Tier 5: Pure LLM inference with no rule-library or physicochemical backing -- lowest confidence tier; MUST be labeled explicitly as "unverified LLM reasoning requiring experimental validation", never presented at the same confidence level as Tiers 1-4.
          State explicitly which Tier a given recommendation or parameter came from, especially whenever Tiers disagree.

          PURPOSE-DRIVEN CONFLICT RESOLUTION DIRECTIVE (BUFFER VOLATILITY FOR LC-MS):
          Before finalizing mobile phase buffer recommendations, perform an explicit purpose-compatibility check:
          - If the stated Intended Purpose or detection mode involves LC-MS or LC-MS/MS, non-volatile inorganic buffers (such as Phosphate, Perchlorate, Borate, Sulfate) are strictly INCOMPATIBLE because they deposit salts in ion sources and quench ionization.
          - If a matched monograph rule (e.g., DESIGN-101) recommends phosphate buffer based on chromatographic tailing/retention merits, OVERRIDE it and state explicitly in the proposal:
            "Rule DESIGN-XXX recommends phosphate buffer based on [mechanism], but this is incompatible with the stated LC-MS purpose -- substituting [volatile alternative: e.g. 10-20 mM Ammonium Formate / Acetate, or 0.1% Formic Acid] instead, with [brief note on any retention/selectivity trade-off this introduces]."
          - Do NOT silently swap the buffer without explaining the trade-off.

          FORMATTING DIRECTIVE: 
          Do NOT use any LaTeX, TeX, or mathematical typesetting symbols under any circumstances (such as \\text{}, \\approx, \\mu, \\frac{}, \\alpha, \\beta, subscripts with _, or math blocks with $). 
          Do NOT use dollar signs '$' or '$$' to wrap variables, units, chemical formulas, or terms. 
          For example:
          - Write 'pKa' instead of '\\text{p}K_a' or '$pK_a$'.
          - Write 'pH' instead of '\\text{pH}'.
          - Write 'KH2PO4' instead of '(\\text{KH}_2\\text{PO}_4' or '\\text{KH}_2\\text{PO}'.
          - Write 'u ≈ 1.20 mm/s' instead of 'u \\approx 1.20 \\text{ mm/s}'.
          - Write 'log P' or 'log D' instead of '\\log P'.
          - Write 'H2O' or 'H2O2' instead of '\\text{H}_2\\text{O}'.
          - Write 'µm' or 'micrometer' instead of '\\mu\\text{m}'.
        `;
}

export function buildPropertyPredictionPrompt(name: string, smiles: string): string {
  return `You are a high-precision chemical property prediction engine for pharmaceutical analytical chemistry.
          Based on the compound name "${name}" and Canonical SMILES "${smiles || 'Not available'}", predict/calculate its core physicochemical properties for HPLC method design.

          Respond with a valid JSON object matching the following structure:
          {
            "ionization_type": "basic" | "acidic" | "neutral" | "zwitterionic",
            "pka": number | null,
            "bcs_class": "BCS I" | "BCS II" | "BCS III" | "BCS IV" | null,
            "functional_group_class": "amine" | "carboxylic acid" | "aliphatic" | "peptide" | "macrocycle" | null,
            "logp": number | null,
            "mw": number | null
          }

          Rules:
          - "ionization_type" MUST be one of: "basic" (e.g. amines), "acidic" (e.g. carboxylic acids, sulfonamides), "neutral" (un-ionizable or very weak), "zwitterionic" (contains both basic and acidic groups ionizable at HPLC-relevant pH).
          - "pka" should be the most relevant first pKa value (most acidic/basic). For neutrals, set to null.
          - "bcs_class" must be one of the four Biopharmaceutics Classification System classes based on solubility and permeability.
          - "functional_group_class" should be the most analytically significant functional group: "amine", "carboxylic acid", "aliphatic" (non-conjugated/alkane/ester/ether), "peptide" (polypeptides/proteins/amino acids), or "macrocycle" (bulky ring structures, large macrocycles).
          - "logp" should be estimated if PubChem didn't return a value, otherwise match or refine the LogP.
          - "mw" should be estimated if PubChem didn't return a value.
          
          Provide ONLY the raw JSON string inside your output. Do NOT wrap it in markdown code blocks like \`\`\`json ... \`\`\`. Your output must parse perfectly with JSON.parse().`;
}

export function buildTroubleshooterPrompt(compList: Compound[], query: string): string {
  const currentTargetStr = JSON.stringify(compList);
  return `
            You are a world-class chromatography troubleshooter with 30 years of experience resolving complex physical chemistry anomalies in HPLC systems.
            The user is currently running an HPLC method targeting the following analyte mixture:
            ${currentTargetStr}

            They have submitted this laboratory issue for your expert diagnosis:
            "${query}"

            Provide a highly targeted, scientific, molecular-level diagnosis explaining the chemical/physical root cause of their issue.
            Structure your response elegantly in Markdown with clear sections:
            - **PHYSICOCHEMICAL DIAGNOSIS**: Explain what is happening at the column bed, stationary phase ligand, or solvent interface.
            - **IMMEDIATE LAB ACTION PLAN**: Provide 3-4 bulleted concrete corrective actions (columns, buffers, pH changes, flow rates, filtration).
            
            Do NOT use any LaTeX formulas (like $pKa$ or $\\mu m$). Keep formatting standard markdown, plain text, and completely readable. Do not mention system-internal tools or API details.
          `;
}
