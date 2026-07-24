import { useState, useEffect, useReducer } from 'react';
import { Compound } from '../ai/promptBuilder';

type CompoundsAction =
  | { type: 'SET_COMPOUNDS'; payload: Compound[] }
  | { type: 'ADD_COMPOUND'; payload: Compound }
  | { type: 'REMOVE_COMPOUND'; payload: number }
  | { type: 'CLEAR_COMPOUNDS' };

function compoundsReducer(state: Compound[], action: CompoundsAction): Compound[] {
  switch (action.type) {
    case 'SET_COMPOUNDS':
      return [...action.payload];
    case 'ADD_COMPOUND':
      return [...state, action.payload];
    case 'REMOVE_COMPOUND': {
      const copy = [...state];
      copy.splice(action.payload, 1);
      return copy;
    }
    case 'CLEAR_COMPOUNDS':
      return [];
    default:
      return state;
  }
}

let globalCompoundsState: Compound[] = [];
const subscribers = new Set<(state: Compound[]) => void>();

export function getActiveCompoundsList(): Compound[] {
  return globalCompoundsState;
}

export function setActiveCompoundsList(list: Compound[]): void {
  globalCompoundsState = Array.isArray(list) ? [...list] : [];
  subscribers.forEach(fn => fn(globalCompoundsState));
}

export function addCompoundToList(compound: Compound): void {
  globalCompoundsState = [...globalCompoundsState, compound];
  subscribers.forEach(fn => fn(globalCompoundsState));
}

export function removeCompoundFromList(index: number): void {
  const copy = [...globalCompoundsState];
  copy.splice(index, 1);
  globalCompoundsState = copy;
  subscribers.forEach(fn => fn(globalCompoundsState));
}

export function clearCompoundsList(): void {
  globalCompoundsState = [];
  subscribers.forEach(fn => fn(globalCompoundsState));
}

export function useActiveCompoundsListState() {
  const [state, dispatch] = useReducer(compoundsReducer, globalCompoundsState);

  useEffect(() => {
    const listener = (newState: Compound[]) => {
      dispatch({ type: 'SET_COMPOUNDS', payload: newState });
    };
    subscribers.add(listener);
    return () => {
      subscribers.delete(listener);
    };
  }, []);

  return [state, dispatch] as const;
}

/**
 * Creates an Array Proxy backing the React State
 */
export function createCompoundsArrayProxy(): Compound[] {
  return new Proxy(globalCompoundsState, {
    get(target, prop, receiver) {
      if (prop === 'push') {
        return function(...args: Compound[]) {
          const updated = [...globalCompoundsState, ...args];
          setActiveCompoundsList(updated);
          return updated.length;
        };
      }
      if (prop === 'splice') {
        return function(start: number, deleteCount?: number, ...items: Compound[]) {
          const copy = [...globalCompoundsState];
          const removed = copy.splice(start, deleteCount as number, ...items);
          setActiveCompoundsList(copy);
          return removed;
        };
      }
      if (prop === 'pop') {
        return function() {
          const copy = [...globalCompoundsState];
          const popped = copy.pop();
          setActiveCompoundsList(copy);
          return popped;
        };
      }
      const val = Reflect.get(globalCompoundsState, prop, receiver);
      if (typeof val === 'function') {
        return val.bind(globalCompoundsState);
      }
      return val;
    },
    set(_target, prop, value) {
      if (typeof prop === 'string' && !isNaN(Number(prop))) {
        const copy = [...globalCompoundsState];
        copy[Number(prop)] = value;
        setActiveCompoundsList(copy);
        return true;
      }
      return true;
    }
  });
}
