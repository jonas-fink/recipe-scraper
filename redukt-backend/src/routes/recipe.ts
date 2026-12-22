import { Router } from 'express';
import {
    validateBody,
    extractRateLimiter,
    protect,
    fileUploadHandler,
} from '#middlewares';
import { extractSchema, saveRecipeSchema, updateRecipeSchema } from '#schemas';
import {
    extract,
    create,
    list,
    update,
    remove,
    community,
    communityOne,
    getOne,
    uploadImage,
} from '#controllers';

const router = Router();

router.get('/community', community);
router.get('/community/:id', communityOne);

router.post(
    '/extract',
    extractRateLimiter,
    validateBody(extractSchema),
    extract,
);
router.post('/', protect, validateBody(saveRecipeSchema), create);
router.get('/', protect, list);
router.get('/:id', protect, getOne);
router.patch('/:id', protect, validateBody(updateRecipeSchema), update);
router.delete('/:id', protect, remove);
router.post(
    '/:id/image',
    protect,
    extractRateLimiter,
    fileUploadHandler,
    uploadImage,
);

export default router;
