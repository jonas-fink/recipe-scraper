import { Router } from 'express';
import {
    register,
    login,
    refresh,
    logout,
    me,
    changeEmail,
    changePassword,
    createMcpToken,
    revokeMcpToken,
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
    mcpTokenSchema,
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
// Persönliches Token für Chat-Clients (siehe src/mcp.ts).
router.post(
    '/mcp-token',
    protect,
    authRateLimiter,
    validateBody(mcpTokenSchema),
    createMcpToken,
);
router.delete('/mcp-token', protect, revokeMcpToken);

export default router;
