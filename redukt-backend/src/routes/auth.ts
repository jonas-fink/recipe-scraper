import { Router } from 'express';
import {
    register,
    login,
    refresh,
    logout,
    me,
    changeEmail,
    changePassword,
} from '#controllers';
import {
    validateBody,
    protect,
    authRateLimiter,
    refreshRateLimiter,
    sameOrigin,
    signupsOpen,
} from '#middlewares';
import {
    signupSchema,
    loginSchema,
    changeEmailSchema,
    changePasswordSchema,
} from '#schemas';

const router = Router();

router.post(
    '/register',
    authRateLimiter,
    signupsOpen,
    validateBody(signupSchema),
    register,
);
router.post('/login', authRateLimiter, validateBody(loginSchema), login);
router.post('/refresh', sameOrigin, refreshRateLimiter, refresh);
router.post('/logout', sameOrigin, logout);
router.get('/me', protect, me);
router.patch(
    '/email',
    protect,
    authRateLimiter,
    validateBody(changeEmailSchema),
    changeEmail,
);
router.patch(
    '/password',
    protect,
    authRateLimiter,
    validateBody(changePasswordSchema),
    changePassword,
);

export default router;
