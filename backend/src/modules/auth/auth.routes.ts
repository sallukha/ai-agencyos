import { Router } from 'express';
import { login, logout, refresh, signup } from './auth.controller.js';
import { forgotPassword, resetPassword } from './auth.reset.js';
import { accept, info } from '../members/invites.controller.js';
import { requireAuth } from '../../middleware/auth.js';

export const authRouter = Router();
authRouter.post('/signup', signup);
authRouter.post('/login', login);
authRouter.post('/logout', logout);
authRouter.post('/refresh', refresh);
authRouter.post('/forgot-password', forgotPassword);
authRouter.post('/reset-password', resetPassword);
authRouter.get('/invite', info);
authRouter.post('/invite/accept', requireAuth, accept);
