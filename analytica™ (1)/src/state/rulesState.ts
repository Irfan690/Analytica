import { useState, useEffect, useReducer } from 'react';

export type Rule = any;

type RulesAction =
  | { type: 'SET_RULES'; payload: Rule[] }
  | { type: 'CLEAR_RULES' };

function rulesReducer(state: Rule[], action: RulesAction): Rule[] {
  switch (action.type) {
    case 'SET_RULES':
      return [...action.payload];
    case 'CLEAR_RULES':
      return [];
    default:
      return state;
  }
}

let globalActiveRulesState: Rule[] = [];
const subscribers = new Set<(state: Rule[]) => void>();

export function getActiveRules(): Rule[] {
  return globalActiveRulesState;
}

export function setActiveRules(list: Rule[]): void {
  globalActiveRulesState = Array.isArray(list) ? [...list] : [];
  subscribers.forEach(fn => fn(globalActiveRulesState));
}

export function clearActiveRules(): void {
  globalActiveRulesState = [];
  subscribers.forEach(fn => fn(globalActiveRulesState));
}

export function useActiveRulesState() {
  const [state, dispatch] = useReducer(rulesReducer, globalActiveRulesState);

  useEffect(() => {
    const listener = (newState: Rule[]) => {
      dispatch({ type: 'SET_RULES', payload: newState });
    };
    subscribers.add(listener);
    return () => {
      subscribers.delete(listener);
    };
  }, []);

  return [state, dispatch] as const;
}

export function createActiveRulesArrayProxy(): Rule[] {
  return new Proxy(globalActiveRulesState, {
    get(target, prop, receiver) {
      if (prop === 'push') {
        return function(...args: Rule[]) {
          const updated = [...globalActiveRulesState, ...args];
          setActiveRules(updated);
          return updated.length;
        };
      }
      if (prop === 'splice') {
        return function(start: number, deleteCount?: number, ...items: Rule[]) {
          const copy = [...globalActiveRulesState];
          const removed = copy.splice(start, deleteCount as number, ...items);
          setActiveRules(copy);
          return removed;
        };
      }
      if (prop === 'pop') {
        return function() {
          const copy = [...globalActiveRulesState];
          const popped = copy.pop();
          setActiveRules(copy);
          return popped;
        };
      }
      const val = Reflect.get(globalActiveRulesState, prop, receiver);
      if (typeof val === 'function') {
        return val.bind(globalActiveRulesState);
      }
      return val;
    },
    set(_target, prop, value) {
      if (typeof prop === 'string' && !isNaN(Number(prop))) {
        const copy = [...globalActiveRulesState];
        copy[Number(prop)] = value;
        setActiveRules(copy);
        return true;
      }
      return true;
    }
  });
}
