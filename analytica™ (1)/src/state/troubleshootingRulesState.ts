import { useState, useEffect, useReducer } from 'react';

export type TroubleshootingRule = any;

type TroubleshootingRulesAction =
  | { type: 'SET_RULES'; payload: TroubleshootingRule[] }
  | { type: 'CLEAR_RULES' };

function troubleshootingRulesReducer(state: TroubleshootingRule[], action: TroubleshootingRulesAction): TroubleshootingRule[] {
  switch (action.type) {
    case 'SET_RULES':
      return [...action.payload];
    case 'CLEAR_RULES':
      return [];
    default:
      return state;
  }
}

let globalTroubleshootingRulesState: TroubleshootingRule[] = [];
const subscribers = new Set<(state: TroubleshootingRule[]) => void>();

export function getActiveTroubleshootingRules(): TroubleshootingRule[] {
  return globalTroubleshootingRulesState;
}

export function setActiveTroubleshootingRules(list: TroubleshootingRule[]): void {
  globalTroubleshootingRulesState = Array.isArray(list) ? [...list] : [];
  subscribers.forEach(fn => fn(globalTroubleshootingRulesState));
}

export function clearActiveTroubleshootingRules(): void {
  globalTroubleshootingRulesState = [];
  subscribers.forEach(fn => fn(globalTroubleshootingRulesState));
}

export function useActiveTroubleshootingRulesState() {
  const [state, dispatch] = useReducer(troubleshootingRulesReducer, globalTroubleshootingRulesState);

  useEffect(() => {
    const listener = (newState: TroubleshootingRule[]) => {
      dispatch({ type: 'SET_RULES', payload: newState });
    };
    subscribers.add(listener);
    return () => {
      subscribers.delete(listener);
    };
  }, []);

  return [state, dispatch] as const;
}

export function createActiveTroubleshootingRulesArrayProxy(): TroubleshootingRule[] {
  return new Proxy(globalTroubleshootingRulesState, {
    get(target, prop, receiver) {
      if (prop === 'push') {
        return function(...args: TroubleshootingRule[]) {
          const updated = [...globalTroubleshootingRulesState, ...args];
          setActiveTroubleshootingRules(updated);
          return updated.length;
        };
      }
      if (prop === 'splice') {
        return function(start: number, deleteCount?: number, ...items: TroubleshootingRule[]) {
          const copy = [...globalTroubleshootingRulesState];
          const removed = copy.splice(start, deleteCount as number, ...items);
          setActiveTroubleshootingRules(copy);
          return removed;
        };
      }
      if (prop === 'pop') {
        return function() {
          const copy = [...globalTroubleshootingRulesState];
          const popped = copy.pop();
          setActiveTroubleshootingRules(copy);
          return popped;
        };
      }
      const val = Reflect.get(globalTroubleshootingRulesState, prop, receiver);
      if (typeof val === 'function') {
        return val.bind(globalTroubleshootingRulesState);
      }
      return val;
    },
    set(_target, prop, value) {
      if (typeof prop === 'string' && !isNaN(Number(prop))) {
        const copy = [...globalTroubleshootingRulesState];
        copy[Number(prop)] = value;
        setActiveTroubleshootingRules(copy);
        return true;
      }
      return true;
    }
  });
}
