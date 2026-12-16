// Test chalne se pehle nakli (test-only) settings. Asli .env kabhi use nahi hoti.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL ??= 'postgresql://test:test@localhost:5432/test';
process.env.JWT_ACCESS_SECRET ??= 'test-access-secret-test-access-secret-1234';
process.env.REFRESH_TOKEN_SECRET ??= 'test-refresh-secret-test-refresh-secret-5678';
