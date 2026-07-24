import { useState, useEffect, useReducer } from 'react';
import { MatchedRule } from '../ai/promptBuilder';

type MatchedRulesAction =
  | { type: 'SET_MATCHED_RULES'; payload: MatchedRule[] }
  | { type: 'CLEAR_MATCHED_RULES' };

function matchedRulesReducer(state: MatchedRule[], action: MatchedRulesAction): MatchedRule[] {
  switch (action.type) {
    case 'SET_MATCHED_RULES':
      return [...action.payload];
    case 'CLEAR_MATCHED_RULES':
      return [];
    default:
      return state;
  }
}

let globalMatchedRulesState: MatchedRule[] = [];
const subscribers = new Set<(state: MatchedRule[]) => void>();

export function getMatchedRulesGlobal(): MatchedRule[] {
  return globalMatchedRulesState;
}

export function setMatchedRulesGlobal(list: MatchedRule[]): void {
  globalMatchedRulesState = Array.isArray(list) ? [...list] : [];
  subscribers.forEach(fn => fn(globalMatchedRulesState));
}

export function clearMatchedRulesGlobal(): void {
  globalMatchedRulesState = [];
  subscribers.forEach(fn => fn(globalMatchedRulesState));
}

export function useMatchedRulesGlobalState() {
  const [state, dispatch] = useReducer(matchedRulesReducer, globalMatchedRulesState);

  useEffect(() => {
    const listener = (newState: MatchedRule[]) => {
      dispatch({ type: 'SET_MATCHED_RULES', payload: newState });
    };
    subscribers.add(listener);
    return () => {
      subscribers.delete(listener);
    };
  }, []);

  return [state, dispatch] as const;
}

export function createMatchedRulesArrayProxy(): MatchedRule[] {
  return new Proxy(globalMatchedRulesState, {
    get(target, prop, receiver) {
      if (prop === 'push') {
        return function(...args: MatchedRule[]) {
          const updated = [...globalMatchedRulesState, ...args];
          setMatchedRulesGlobal(updated);
          return updated.length;
        };
      }
      if (prop === 'splice') {
        return function(start: number, deleteCount?: number, ...items: MatchedRule[]) {
          const copy = [...globalMatchedRulesState];
          const removed = copy.splice(start, deleteCount as number, ...items);
          setMatchedRulesGlobal(copy);
          return removed;
        };
      }
      if (prop === 'pop') {
        return function() {
          const copy = [...globalMatchedRulesState];
          const popped = copy.pop();
          setMatchedRulesGlobal(copy);
          return popped;
        };
      }
      const val = Reflect.get(globalMatchedRulesState, prop, receiver);
      if (typeof val === 'function') {
        return val.bind(globalMatchedRulesState);
      }
      return val;
    },
    set(_target, prop, value) {
      if (typeof prop === 'string' && !isNaN(Number(prop))) {
        const copy = [...globalMatchedRulesState];
        copy[Number(prop)] = value;
        setMatchedRulesGlobal(copy);
        return true;
      }
      return true;
    }
  });
}
