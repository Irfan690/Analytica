import { useState, useEffect, useReducer } from 'react';

type ModeAction =
  | { type: 'SET_MODE'; payload: string };

function modeReducer(state: string, action: ModeAction): string {
  switch (action.type) {
    case 'SET_MODE':
      return action.payload;
    default:
      return state;
  }
}

let globalTroubleshootTargetModeState: string = 'active';
const subscribers = new Set<(state: string) => void>();

export function getTroubleshootTargetMode(): string {
  return globalTroubleshootTargetModeState;
}

export function setTroubleshootTargetMode(mode: string): void {
  globalTroubleshootTargetModeState = mode;
  subscribers.forEach(fn => fn(globalTroubleshootTargetModeState));
}

export function useTroubleshootTargetModeState() {
  const [state, dispatch] = useReducer(modeReducer, globalTroubleshootTargetModeState);

  useEffect(() => {
    const listener = (newState: string) => {
      dispatch({ type: 'SET_MODE', payload: newState });
    };
    subscribers.add(listener);
    return () => {
      subscribers.delete(listener);
    };
  }, []);

  return [state, dispatch] as const;
}
