// Run: node src/utils/filter.check.ts
import assert from 'node:assert/strict';
import { applyFilters } from './filter.ts';

const r = (
    title: string,
    category: string | null,
    cookTimeMinutes: number | null,
    taste: number | null = null,
    difficulty: number | null = null,
) => ({
    title,
    category,
    cookTimeMinutes,
    rating: { count: 1, taste, difficulty, nutrition: null },
});
const all = [
    r('Zwiebelsuppe', 'Dinner', 45, 4, 3),
    r('Apfelkuchen', 'Dessert', null, 5, 1),
    r('Müsli', 'Breakfast', 5, null, null),
];
const titles = (f: Parameters<typeof applyFilters>[1]) =>
    applyFilters(all, f).map((x) => x.title);

assert.deepEqual(titles({}), ['Zwiebelsuppe', 'Apfelkuchen', 'Müsli']);
assert.deepEqual(titles({ sort: 'az' }), ['Apfelkuchen', 'Müsli', 'Zwiebelsuppe']);
assert.deepEqual(titles({ sort: 'time' }), ['Müsli', 'Zwiebelsuppe', 'Apfelkuchen']);
assert.deepEqual(titles({ sort: 'taste' }), ['Apfelkuchen', 'Zwiebelsuppe', 'Müsli']);
assert.deepEqual(titles({ sort: 'easy' }), ['Apfelkuchen', 'Zwiebelsuppe', 'Müsli']);
assert.deepEqual(titles({ time: '30' }), ['Müsli'], 'unbekannte Zeit fällt raus');
assert.deepEqual(titles({ rating: '4' }), ['Zwiebelsuppe', 'Apfelkuchen']);
assert.deepEqual(titles({ category: 'Dessert' }), ['Apfelkuchen']);
assert.deepEqual(titles({ q: 'frühstück' }), ['Müsli'], 'deutsches Label');
assert.deepEqual(titles({ q: '  SUPPE ' }), ['Zwiebelsuppe']);

console.log('filter: alle Checks bestanden ✓');
