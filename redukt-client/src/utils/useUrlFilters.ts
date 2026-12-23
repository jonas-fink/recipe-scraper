import { useSearchParams } from 'react-router';
import type { Filters } from './filter';

// Filterzustand in der URL: Zurück aus der Detailansicht behält die Auswahl.
export const useUrlFilters = () => {
    const [params, setParams] = useSearchParams();
    const set = (key: string, value: string) =>
        setParams(
            (p) => {
                if (value) p.set(key, value);
                else p.delete(key);
                return p;
            },
            { replace: true },
        );
    return [Object.fromEntries(params) as Filters & Record<string, string>, set] as const;
};
