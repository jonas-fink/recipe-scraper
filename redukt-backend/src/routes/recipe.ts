import { Router } from 'express';
import {
    validateBody,
    extractRateLimiter,
    protect,
    fileUploadHandler,
} from '#middlewares';
import {
    extractSchema,
    saveRecipeSchema,
    updateRecipeSchema,
    rateSchema,
    renameListSchema,
} from '#schemas';
import {
    extract,
    create,
    list,
    update,
    remove,
    community,
    communityOne,
    rate,
    getOne,
    uploadImage,
    renameList,
    deleteList,
} from '#controllers';

const router = Router();

router.get('/community', protect, community);
router.get('/community/:id', protect, communityOne);
router.put(
    '/community/:id/rating',
    protect,
    validateBody(rateSchema),
    rate,
);

router.post(
    '/extract',
    protect,
    extractRateLimiter,
    validateBody(extractSchema),
    extract,
);
router.patch(
    '/lists/:name',
    protect,
    validateBody(renameListSchema),
    renameList,
);
router.delete('/lists/:name', protect, deleteList);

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
