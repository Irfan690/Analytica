import { useState, useEffect, useReducer } from 'react';

export type CompoundProperties = any;

type PropertiesAction =
  | { type: 'SET_PROPERTIES'; payload: CompoundProperties }
  | { type: 'CLEAR_PROPERTIES' };

function propertiesReducer(state: CompoundProperties, action: PropertiesAction): CompoundProperties {
  switch (action.type) {
    case 'SET_PROPERTIES':
      return action.payload;
    case 'CLEAR_PROPERTIES':
      return null;
    default:
      return state;
  }
}

let globalCompoundPropertiesState: CompoundProperties = null;
const subscribers = new Set<(state: CompoundProperties) => void>();

export function getActiveCompoundProperties(): CompoundProperties {
  return globalCompoundPropertiesState;
}

export function setActiveCompoundProperties(props: CompoundProperties): void {
  globalCompoundPropertiesState = props;
  subscribers.forEach(fn => fn(globalCompoundPropertiesState));
}

export function clearActiveCompoundProperties(): void {
  globalCompoundPropertiesState = null;
  subscribers.forEach(fn => fn(globalCompoundPropertiesState));
}

export function useActiveCompoundPropertiesState() {
  const [state, dispatch] = useReducer(propertiesReducer, globalCompoundPropertiesState);

  useEffect(() => {
    const listener = (newState: CompoundProperties) => {
      dispatch({ type: 'SET_PROPERTIES', payload: newState });
    };
    subscribers.add(listener);
    return () => {
      subscribers.delete(listener);
    };
  }, []);

  return [state, dispatch] as const;
}
