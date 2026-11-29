import { createContext, useContext, type Context } from 'react';
import type { NetWorthPerson } from '../types';

export const NetWorthPeopleContext: Context<readonly NetWorthPerson[]> = createContext<readonly NetWorthPerson[]>([]);

const MIN_PEOPLE_FOR_HOLDER: number = 2;

export interface NetWorthPeople {
    readonly people: readonly NetWorthPerson[];
    readonly multi: boolean;
}

export function useNetWorthPeople(): NetWorthPeople {
    const people: readonly NetWorthPerson[] = useContext(NetWorthPeopleContext);
    return { people, multi: people.length >= MIN_PEOPLE_FOR_HOLDER };
}
