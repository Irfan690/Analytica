import {
  buildCompoundSummary,
  buildKineticSuggestionsText,
  buildMatchedRulesSummary,
  buildMultiComponentDirectives,
  buildMethodForgePrompt,
  buildPropertyPredictionPrompt,
  buildTroubleshooterPrompt
} from './promptBuilder';
import { generateContent } from './geminiClient';
import { renderSimulationCanvas } from '../chromatography/simulatorRenderer';
import { renderSimulationTable } from '../components/PeakTable';
import {
  getActiveCompoundsList,
  setActiveCompoundsList,
  addCompoundToList,
  removeCompoundFromList,
  clearCompoundsList,
  createCompoundsArrayProxy
} from '../state/compoundsState';
import {
  getMatchedRulesGlobal,
  setMatchedRulesGlobal,
  clearMatchedRulesGlobal,
  createMatchedRulesArrayProxy
} from '../state/matchedRulesState';
import {
  getActiveRules,
  setActiveRules,
  clearActiveRules,
  createActiveRulesArrayProxy
} from '../state/rulesState';
import {
  getActiveTroubleshootingRules,
  setActiveTroubleshootingRules,
  clearActiveTroubleshootingRules,
  createActiveTroubleshootingRulesArrayProxy
} from '../state/troubleshootingRulesState';
import {
  getActiveCompoundProperties,
  setActiveCompoundProperties,
  clearActiveCompoundProperties,
  useActiveCompoundPropertiesState
} from '../state/compoundPropertiesState';
import {
  getTroubleshootTargetMode,
  setTroubleshootTargetMode,
  useTroubleshootTargetModeState
} from '../state/troubleshootTargetModeState';

export * from './promptBuilder';
export * from './geminiClient';
export * from '../chromatography/simulatorRenderer';
export * from '../components/PeakTable';
export * from '../state/compoundsState';
export * from '../state/matchedRulesState';
export * from '../state/rulesState';
export * from '../state/troubleshootingRulesState';
export * from '../state/compoundPropertiesState';
export * from '../state/troubleshootTargetModeState';

// Attach to window for global inline scripts compatibility
if (typeof window !== 'undefined') {
  (window as any).MethodForgeAI = {
    buildCompoundSummary,
    buildKineticSuggestionsText,
    buildMatchedRulesSummary,
    buildMultiComponentDirectives,
    buildMethodForgePrompt,
    buildPropertyPredictionPrompt,
    buildTroubleshooterPrompt,
    generateContent
  };
  (window as any).renderSimulationCanvas = renderSimulationCanvas;
  (window as any).renderSimulationTable = renderSimulationTable;

  (window as any).MethodForgeState = {
    getActiveCompoundsList,
    setActiveCompoundsList,
    addCompoundToList,
    removeCompoundFromList,
    clearCompoundsList,
    getMatchedRulesGlobal,
    setMatchedRulesGlobal,
    clearMatchedRulesGlobal,
    getActiveRules,
    setActiveRules,
    clearActiveRules,
    getActiveTroubleshootingRules,
    setActiveTroubleshootingRules,
    clearActiveTroubleshootingRules,
    getActiveCompoundProperties,
    setActiveCompoundProperties,
    clearActiveCompoundProperties,
    getTroubleshootTargetMode,
    setTroubleshootTargetMode
  };

  // Bind activeCompoundsList on window using React State Proxy getter/setter
  Object.defineProperty(window, 'activeCompoundsList', {
    get() {
      return createCompoundsArrayProxy();
    },
    set(val) {
      setActiveCompoundsList(val);
    },
    configurable: true,
    enumerable: true
  });

  // Bind matchedRulesGlobal on window using React State Proxy getter/setter
  Object.defineProperty(window, 'matchedRulesGlobal', {
    get() {
      return createMatchedRulesArrayProxy();
    },
    set(val) {
      setMatchedRulesGlobal(val);
    },
    configurable: true,
    enumerable: true
  });

  // Bind activeRules on window using React State Proxy getter/setter
  Object.defineProperty(window, 'activeRules', {
    get() {
      return createActiveRulesArrayProxy();
    },
    set(val) {
      setActiveRules(val);
    },
    configurable: true,
    enumerable: true
  });

  // Bind activeTroubleshootingRules on window using React State Proxy getter/setter
  Object.defineProperty(window, 'activeTroubleshootingRules', {
    get() {
      return createActiveTroubleshootingRulesArrayProxy();
    },
    set(val) {
      setActiveTroubleshootingRules(val);
    },
    configurable: true,
    enumerable: true
  });

  // Bind activeCompoundProperties on window using React State Proxy getter/setter
  Object.defineProperty(window, 'activeCompoundProperties', {
    get() {
      return getActiveCompoundProperties();
    },
    set(val) {
      setActiveCompoundProperties(val);
    },
    configurable: true,
    enumerable: true
  });

  // Bind troubleshootTargetMode on window using React State Proxy getter/setter
  Object.defineProperty(window, 'troubleshootTargetMode', {
    get() {
      return getTroubleshootTargetMode();
    },
    set(val) {
      setTroubleshootTargetMode(val);
    },
    configurable: true,
    enumerable: true
  });
}

