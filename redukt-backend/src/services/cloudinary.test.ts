import assert from 'node:assert/strict';
import { publicIdFromUrl } from './cloudinary.ts';

const base = 'https://res.cloudinary.com/demo/image/upload';
assert.equal(
    publicIdFromUrl(
        `${base}/v1699999999/recipes/user_abc/recipe_123.jpg`,
        'demo',
        'abc',
    ),
    'recipes/user_abc/recipe_123',
);
// No version segment.
assert.equal(
    publicIdFromUrl(`${base}/recipes/user_abc/recipe_123.png`, 'demo', 'abc'),
    'recipes/user_abc/recipe_123',
);
// Not a Cloudinary upload URL.
assert.equal(
    publicIdFromUrl('https://example.com/photo.jpg', 'demo', 'abc'),
    null,
);
// Other user's folder / other cloud / spoofed host → never deletable.
assert.equal(
    publicIdFromUrl(`${base}/recipes/user_xyz/r.jpg`, 'demo', 'abc'),
    null,
);
assert.equal(
    publicIdFromUrl(`${base}/recipes/user_abc/r.jpg`, 'other', 'abc'),
    null,
);
assert.equal(
    publicIdFromUrl(
        'https://evil.com/x/upload/recipes/user_abc/r.jpg',
        'demo',
        'abc',
    ),
    null,
);
