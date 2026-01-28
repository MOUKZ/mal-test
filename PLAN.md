# eKYC Take-Home Assessment - Implementation Plan

## Tech Stack

| Layer | Technology | Why |
|-------|------------|-----|
| **Backend** | Express 5 + TypeScript | Required by spec |
| **Database** | SQLite + Prisma | Easy setup, real persistence, type-safe |
| **Validation** | Zod | Runtime validation, great TypeScript inference |
| **Logging** | Pino | Structured JSON logging, fast |
| **Mobile** | Expo + Expo Router | Required by spec, file-based routing |
| **State** | Zustand | Lightweight, easy persistence |
| **API Client** | Axios | Interceptors for token refresh |
| **Secure Storage** | expo-secure-store | For tokens (not AsyncStorage) |
| **Testing** | Jest + Supertest (API), Jest + React Testing Library (Mobile) | Standard, good DX |

---

## Security Model

### Single Device Login
- On login, **revoke all active sessions** for the user
- Only one device can be logged in at a time
- Simplifies session management, prevents session sprawl

### Device ID Binding
- Client generates a stable `deviceId` (stored in secure storage)
- `deviceId` is sent with login and refresh requests
- Backend validates `deviceId` matches the session
- Mismatch = potential session hijacking → immediate revocation

### Token Rotation
- On each refresh, generate a **new refresh token**
- Old token becomes invalid immediately
- Reduces window of token theft

### Reuse Detection
- Store `previousRefreshTokenHash` in session
- If someone uses the old token after rotation:
  - Attacker stole the token before legitimate refresh
  - **Revoke entire session** → both attacker and user logged out
  - User must re-authenticate (security over convenience)

### Token Hashing
- **Passwords**: bcrypt (cost 12) - slow hash for low-entropy secrets
- **Refresh tokens**: HMAC-SHA256 - fast hash for high-entropy tokens
  - Refresh tokens are 48 random bytes - brute force is impossible
  - Fast lookup by hash is important for performance

---

## Monorepo Structure

```
ekyc-app/
├── package.json                 # Workspace root
├── .env.example                 # Environment template
├── .gitignore
├── tsconfig.base.json           # Shared TS config
├── packages/
│   ├── backend/
│   │   ├── src/
│   │   │   ├── app.ts           # Express app (no listen)
│   │   │   ├── server.ts        # Entry point (listen)
│   │   │   ├── config/
│   │   │   │   └── index.ts     # dotenv config
│   │   │   ├── routes/
│   │   │   │   ├── auth.routes.ts
│   │   │   │   └── v1.routes.ts
│   │   │   ├── controllers/
│   │   │   │   ├── auth.controller.ts
│   │   │   │   ├── user.controller.ts
│   │   │   │   ├── onboarding.controller.ts
│   │   │   │   └── verification.controller.ts
│   │   │   ├── services/
│   │   │   │   ├── auth.service.ts
│   │   │   │   └── onboarding.service.ts
│   │   │   ├── middleware/
│   │   │   │   ├── auth.middleware.ts
│   │   │   │   ├── error.middleware.ts
│   │   │   │   └── requestId.middleware.ts
│   │   │   ├── lib/
│   │   │   │   ├── db.ts        # Prisma client
│   │   │   │   ├── jwt.ts
│   │   │   │   ├── crypto.ts    # Token hashing
│   │   │   │   └── logger.ts
│   │   │   ├── schemas/         # Zod schemas
│   │   │   │   ├── auth.schema.ts
│   │   │   │   └── onboarding.schema.ts
│   │   │   └── types/
│   │   │       └── index.ts
│   │   ├── prisma/
│   │   │   └── schema.prisma
│   │   ├── tests/
│   │   │   ├── auth.test.ts
│   │   │   ├── session.test.ts      # Token rotation, reuse detection
│   │   │   └── onboarding.test.ts
│   │   ├── .env
│   │   ├── .env.example
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── mobile/
│       ├── app/
│       │   ├── _layout.tsx      # Root layout
│       │   ├── index.tsx        # Entry redirect
│       │   ├── (auth)/
│       │   │   ├── _layout.tsx
│       │   │   └── login.tsx
│       │   └── (app)/
│       │       ├── _layout.tsx  # Auth guard here
│       │       ├── (tabs)/
│       │       │   ├── _layout.tsx
│       │       │   ├── index.tsx    # Home
│       │       │   └── settings.tsx
│       │       └── onboarding/
│       │           ├── _layout.tsx
│       │           ├── profile.tsx
│       │           ├── document.tsx
│       │           ├── address.tsx
│       │           ├── consents.tsx
│       │           └── review.tsx
│       ├── components/
│       ├── store/
│       │   ├── auth.store.ts
│       │   ├── onboarding.store.ts
│       │   ├── verification.store.ts
│       │   └── theme.store.ts
│       ├── lib/
│       │   ├── api/
│       │   │   └── client.ts    # Axios + interceptors
│       │   ├── storage.ts       # AsyncStorage wrapper
│       │   ├── secure-storage.ts
│       │   └── device-id.ts     # Stable device ID generation
│       ├── constants/
│       │   ├── config.ts
│       │   └── theme.ts
│       ├── types/
│       ├── __tests__/
│       ├── package.json
│       └── tsconfig.json
```

---

## Environment Variables

### Backend (.env)

```env
# Server
PORT=3000
NODE_ENV=development

# Database
DATABASE_URL="file:./dev.db"

# JWT
JWT_SECRET=your-super-secret-key-change-in-production
JWT_ACCESS_EXPIRES_IN=600        # 10 minutes in seconds
JWT_REFRESH_EXPIRES_IN=2592000   # 30 days in seconds

# Security
REFRESH_TOKEN_SECRET=another-secret-for-hmac-hashing

# Logging
LOG_LEVEL=debug
```

### Mobile (constants/config.ts)

```typescript
export const config = {
  API_BASE_URL: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000',
  API_TIMEOUT: 10000,
  STORAGE_KEYS: {
    DEVICE_ID: 'device_id',
    SESSION: 'auth_session',
    ONBOARDING: 'onboarding_draft',
    THEME: 'theme_preference',
  },
};
```

---

## Database Schema (Prisma)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model User {
  id           String   @id @default(cuid())
  email        String   @unique
  passwordHash String
  fullName     String
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  sessions             Session[]
  onboardingSubmission OnboardingSubmission?
  verificationStatus   VerificationStatus?
}

model Session {
  id                       String        @id @default(cuid())
  userId                   String
  deviceId                 String        // Device binding
  refreshTokenHash         String        @unique
  previousRefreshTokenHash String?       // For reuse detection
  refreshCounter           Int           @default(0)
  status                   SessionStatus @default(ACTIVE)
  expiresAt                DateTime
  issuedAt                 DateTime      @default(now())
  lastUsedAt               DateTime      @default(now())
  revokedAt                DateTime?

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([refreshTokenHash])
  @@index([previousRefreshTokenHash])
}

enum SessionStatus {
  ACTIVE
  REVOKED
  EXPIRED
}

model OnboardingSubmission {
  id             String   @id @default(cuid())
  userId         String   @unique
  deviceId       String   // Track which device submitted
  fullName       String
  dateOfBirth    String
  nationality    String
  documentType   String
  documentNumber String
  addressLine1   String
  city           String
  country        String
  termsAccepted  Boolean
  submittedAt    DateTime @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model VerificationStatus {
  id        String            @id @default(cuid())
  userId    String            @unique
  status    VerificationState @default(NOT_STARTED)
  reasons   String?           # JSON string for array
  updatedAt DateTime          @updatedAt
  createdAt DateTime          @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
}

enum VerificationState {
  NOT_STARTED
  IN_PROGRESS
  APPROVED
  REJECTED
  MANUAL_REVIEW
}
```

---

## API Contracts

### Error Format (Consistent across all endpoints)

```typescript
interface ApiError {
  error: {
    code: string;        // e.g., "VALIDATION_ERROR", "INVALID_CREDENTIALS"
    message: string;     // Human-readable
    details?: {
      fieldErrors?: Record<string, string>;
    };
  };
}
```

### Error Codes

| Code | HTTP | When |
|------|------|------|
| `VALIDATION_ERROR` | 400 | Invalid input format |
| `INVALID_CREDENTIALS` | 401 | Wrong email/password |
| `INVALID_GRANT` | 401 | Invalid/expired refresh token |
| `TOKEN_REUSE_DETECTED` | 401 | Old refresh token used after rotation |
| `DEVICE_MISMATCH` | 401 | deviceId doesn't match session |
| `SESSION_REVOKED` | 401 | Session was revoked (e.g., logged in elsewhere) |
| `UNAUTHORIZED` | 401 | Missing/invalid access token |
| `EMAIL_EXISTS` | 409 | Email already registered |
| `ALREADY_SUBMITTED` | 409 | Onboarding already submitted |

### Endpoints

#### POST /v1/auth/login

```typescript
// Request
{
  email: string;
  password: string;
  deviceId: string;  // Client-generated stable ID
}

// Response 200
{
  user: {
    id: string;
    email: string;
    fullName: string;
  };
  session: {
    accessToken: string;
    refreshToken: string;
    expiresAt: string;  // ISO timestamp for access token
  };
}
```

#### POST /v1/auth/refresh

```typescript
// Request
{
  refreshToken: string;
  deviceId: string;  // Must match session's deviceId
}

// Response 200
{
  accessToken: string;
  refreshToken: string;  // NEW token (rotation)
  expiresAt: string;
}
```

#### GET /v1/me

```typescript
// Headers: Authorization: Bearer <accessToken>

// Response 200
{
  id: string;
  email: string;
  fullName: string;
}
```

#### POST /v1/onboarding/submit

```typescript
// Headers: Authorization: Bearer <accessToken>

// Request
{
  deviceId: string;
  draft: {
    profile: {
      fullName: string;
      dateOfBirth: string;  // YYYY-MM-DD
      nationality: string;
    };
    document: {
      documentType: "PASSPORT" | "NATIONAL_ID" | "DRIVERS_LICENSE";
      documentNumber: string;
    };
    address: {
      addressLine1: string;
      city: string;
      country: string;
    };
    consents: {
      termsAccepted: boolean;  // Must be true
    };
  };
}

// Response 200
{
  submissionId: string;
  status: "RECEIVED";
}
```

#### GET /v1/verification/status

```typescript
// Headers: Authorization: Bearer <accessToken>

// Response 200
{
  status: "NOT_STARTED" | "IN_PROGRESS" | "APPROVED" | "REJECTED" | "MANUAL_REVIEW";
  updatedAt: string;  // ISO timestamp
  details: {
    reasons: string[];
  };
}
```

---

## TDD Test Plan

### Backend Tests

#### auth.test.ts - Core Authentication

```typescript
describe('POST /v1/auth/login', () => {
  it('returns user and session on valid credentials', async () => {
    // Arrange: seed user
    // Act: POST /v1/auth/login
    // Assert: 200, user object, session with tokens
  });

  it('returns INVALID_CREDENTIALS on wrong password', async () => {
    // Assert: 401, error.code === 'INVALID_CREDENTIALS'
  });

  it('returns INVALID_CREDENTIALS on unknown email', async () => {
    // Assert: 401, same error code (don't leak user existence)
  });

  it('returns VALIDATION_ERROR on missing fields', async () => {
    // Assert: 400, fieldErrors for missing fields
  });

  it('revokes all previous sessions on login (single device)', async () => {
    // Arrange: login once
    // Act: login again with different deviceId
    // Assert: first session is REVOKED
  });
});

describe('GET /v1/me', () => {
  it('returns user on valid access token', async () => {});

  it('returns UNAUTHORIZED on missing token', async () => {});

  it('returns UNAUTHORIZED on expired token', async () => {});

  it('returns UNAUTHORIZED on invalid token', async () => {});
});
```

#### session.test.ts - Token Security

```typescript
describe('POST /v1/auth/refresh', () => {
  it('returns new token pair on valid refresh', async () => {
    // Assert: new accessToken, new refreshToken (rotated)
  });

  it('invalidates old refresh token after rotation', async () => {
    // Arrange: refresh once
    // Act: try to use old refresh token
    // Assert: TOKEN_REUSE_DETECTED, session revoked
  });

  it('returns DEVICE_MISMATCH when deviceId differs', async () => {
    // Arrange: login with deviceId A
    // Act: refresh with deviceId B
    // Assert: 401, DEVICE_MISMATCH
  });

  it('returns INVALID_GRANT on expired refresh token', async () => {
    // Arrange: create session with past expiresAt
    // Act: try to refresh
    // Assert: 401, INVALID_GRANT
  });

  it('returns INVALID_GRANT on unknown refresh token', async () => {});

  it('returns SESSION_REVOKED on revoked session', async () => {
    // Arrange: login, then login again (revokes first)
    // Act: try to refresh first session
    // Assert: 401, SESSION_REVOKED
  });
});

describe('Token Reuse Detection', () => {
  it('detects reuse and revokes session', async () => {
    // Scenario: attacker steals token before legitimate refresh
    // 1. Login → get refresh token T1
    // 2. Attacker copies T1
    // 3. Legitimate user refreshes → T1 becomes previous, T2 is current
    // 4. Attacker tries to use T1
    // 5. System detects T1 is previousRefreshTokenHash
    // 6. Session revoked → both kicked out
    // 7. User must re-authenticate
  });
});
```

#### onboarding.test.ts - Submission

```typescript
describe('POST /v1/onboarding/submit', () => {
  it('returns submissionId on valid draft', async () => {});

  it('returns fieldErrors on missing required fields', async () => {
    // Assert: error.details.fieldErrors has specific field paths
  });

  it('returns ALREADY_SUBMITTED on duplicate submission', async () => {});

  it('validates deviceId matches session', async () => {
    // Prevents submission from hijacked session
  });

  it('sets verification status to IN_PROGRESS', async () => {});
});
```

### Mobile Tests

#### auth.store.test.ts

```typescript
describe('AuthStore', () => {
  it('transitions to loading on login start', () => {});

  it('transitions to authenticated on login success', () => {});

  it('transitions to unauthenticated on login failure', () => {});

  it('stores session in secure storage', () => {});

  it('clears session on logout', () => {});

  it('sets expiredMessage on session expiry logout', () => {});
});
```

#### api-client.test.ts

```typescript
describe('API Client 401 Interceptor', () => {
  it('attempts refresh on 401', async () => {});

  it('retries original request after successful refresh', async () => {});

  it('queues concurrent 401s during refresh', async () => {});

  it('logs out on TOKEN_REUSE_DETECTED without refresh', async () => {});

  it('logs out on DEVICE_MISMATCH without refresh', async () => {});

  it('logs out on refresh failure', async () => {});

  it('does not refresh for auth endpoints', async () => {});
});
```

#### onboarding.store.test.ts

```typescript
describe('OnboardingStore', () => {
  it('persists draft to AsyncStorage', () => {});

  it('loads draft from AsyncStorage on init', () => {});

  it('clears draft only on successful submit', () => {});

  it('preserves draft on submit error', () => {});
});
```

---

## Implementation Order (TDD)

### Phase 1: Project Setup (5 min)

```bash
# 1. Initialize monorepo
mkdir ekyc-app && cd ekyc-app
npm init -y

# 2. Configure workspaces
# 3. Create backend package
# 4. Setup Prisma + SQLite
# 5. Setup Jest + Supertest
# 6. Create mobile package with Expo
```

### Phase 2: Backend Auth (25 min)

**TDD Cycle:**

1. **Test:** Login returns user + session
2. **Implement:** Route, controller, service, Prisma, bcrypt, JWT
3. **Test:** Login with wrong password → 401
4. **Implement:** Error handling
5. **Test:** Login revokes previous sessions
6. **Implement:** Single device policy
7. **Test:** /me with valid token
8. **Implement:** Auth middleware
9. **Test:** Refresh returns new tokens
10. **Implement:** Token rotation
11. **Test:** Refresh with old token → TOKEN_REUSE_DETECTED
12. **Implement:** Reuse detection
13. **Test:** Refresh with wrong deviceId → DEVICE_MISMATCH
14. **Implement:** Device binding

### Phase 3: Backend Onboarding (15 min)

1. **Test:** Submit with valid draft → submissionId
2. **Implement:** Route, validation (Zod), service
3. **Test:** Submit with invalid draft → fieldErrors
4. **Implement:** Error mapping
5. **Test:** GET /verification/status
6. **Implement:** Status endpoint

### Phase 4: Mobile Auth (15 min)

1. Setup Expo Router structure
2. **Test:** Auth store state transitions
3. **Implement:** Auth store with secure storage
4. **Test:** API client 401 handling
5. **Implement:** Axios interceptors with refresh + queue
6. Build Login screen
7. Implement device ID generation

### Phase 5: Mobile Onboarding (15 min)

1. **Test:** Onboarding store persistence
2. **Implement:** Onboarding store
3. Build 5 screens with local ↔ global sync
4. Build review + submit

### Phase 6: Polish (10 min)

1. Theme store + toggle
2. Route guards
3. Verification status on Home
4. Loading/error states
5. Final demo

---

## Key Implementation Details

### 1. Login Flow (Backend)

```typescript
// services/auth.service.ts
async login(email: string, password: string, deviceId: string) {
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError('INVALID_CREDENTIALS', 'Invalid email or password', 401);
  }

  // Single device: revoke all active sessions
  await prisma.session.updateMany({
    where: { userId: user.id, status: 'ACTIVE' },
    data: { status: 'REVOKED', revokedAt: new Date() },
  });

  // Generate tokens
  const refreshToken = crypto.randomBytes(48).toString('hex');
  const accessToken = jwt.sign(
    { sub: user.id, email: user.email },
    config.JWT_SECRET,
    { expiresIn: config.JWT_ACCESS_EXPIRES_IN }
  );

  // Store session with hashed refresh token
  await prisma.session.create({
    data: {
      userId: user.id,
      deviceId,
      refreshTokenHash: hashRefreshToken(refreshToken),
      expiresAt: new Date(Date.now() + config.JWT_REFRESH_EXPIRES_IN * 1000),
    },
  });

  return {
    user: { id: user.id, email: user.email, fullName: user.fullName },
    session: {
      accessToken,
      refreshToken,
      expiresAt: new Date(Date.now() + config.JWT_ACCESS_EXPIRES_IN * 1000).toISOString(),
    },
  };
}
```

### 2. Refresh Flow with Rotation + Reuse Detection (Backend)

```typescript
// services/auth.service.ts
async refresh(refreshToken: string, deviceId: string) {
  const tokenHash = hashRefreshToken(refreshToken);

  // Check current token
  let session = await prisma.session.findUnique({
    where: { refreshTokenHash: tokenHash },
    include: { user: true },
  });

  // If not found, check if it's a previous token (reuse detection)
  if (!session) {
    session = await prisma.session.findFirst({
      where: { previousRefreshTokenHash: tokenHash },
      include: { user: true },
    });

    if (session) {
      // REUSE DETECTED: Someone used an old token after rotation
      // This means the token was stolen before the legitimate refresh
      await prisma.session.update({
        where: { id: session.id },
        data: { status: 'REVOKED', revokedAt: new Date() },
      });
      throw new AppError('TOKEN_REUSE_DETECTED', 'Refresh token reuse detected. Session revoked.', 401);
    }

    throw new AppError('INVALID_GRANT', 'Invalid refresh token', 401);
  }

  // Check session status
  if (session.status === 'REVOKED') {
    throw new AppError('SESSION_REVOKED', 'Session has been revoked', 401);
  }

  if (session.status === 'EXPIRED' || session.expiresAt < new Date()) {
    await prisma.session.update({
      where: { id: session.id },
      data: { status: 'EXPIRED' },
    });
    throw new AppError('INVALID_GRANT', 'Refresh token expired', 401);
  }

  // Validate device
  if (session.deviceId !== deviceId) {
    // Potential session hijacking
    await prisma.session.update({
      where: { id: session.id },
      data: { status: 'REVOKED', revokedAt: new Date() },
    });
    throw new AppError('DEVICE_MISMATCH', 'Device mismatch. Session revoked.', 401);
  }

  // Rotate token
  const newRefreshToken = crypto.randomBytes(48).toString('hex');
  const newAccessToken = jwt.sign(
    { sub: session.user.id, email: session.user.email },
    config.JWT_SECRET,
    { expiresIn: config.JWT_ACCESS_EXPIRES_IN }
  );

  await prisma.session.update({
    where: { id: session.id },
    data: {
      previousRefreshTokenHash: session.refreshTokenHash,  // Store old for reuse detection
      refreshTokenHash: hashRefreshToken(newRefreshToken),
      refreshCounter: { increment: 1 },
      lastUsedAt: new Date(),
    },
  });

  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
    expiresAt: new Date(Date.now() + config.JWT_ACCESS_EXPIRES_IN * 1000).toISOString(),
  };
}
```

### 3. Token Hashing (Backend)

```typescript
// lib/crypto.ts
import crypto from 'crypto';
import { config } from '../config';

export function hashRefreshToken(token: string): string {
  return crypto
    .createHmac('sha256', config.REFRESH_TOKEN_SECRET)
    .update(token)
    .digest('hex');
}
```

### 4. Device ID Generation (Mobile)

```typescript
// lib/device-id.ts
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { config } from '@/constants/config';

let cachedDeviceId: string | null = null;

export async function getDeviceId(): Promise<string> {
  if (cachedDeviceId) return cachedDeviceId;

  let deviceId = await SecureStore.getItemAsync(config.STORAGE_KEYS.DEVICE_ID);

  if (!deviceId) {
    // Generate new stable device ID
    deviceId = Crypto.randomUUID();
    await SecureStore.setItemAsync(config.STORAGE_KEYS.DEVICE_ID, deviceId);
  }

  cachedDeviceId = deviceId;
  return deviceId;
}
```

### 5. 401 Interceptor with Security Error Handling (Mobile)

```typescript
// lib/api/client.ts
let isRefreshing = false;
let failedQueue: Array<{ resolve: Function; reject: Function }> = [];

const processQueue = (error: Error | null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve();
  });
  failedQueue = [];
};

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const errorCode = error.response?.data?.error?.code;

    if (error.response?.status === 401 && !originalRequest._retry) {
      // Skip refresh for auth endpoints
      if (originalRequest.url?.includes('/auth/')) {
        return Promise.reject(error);
      }

      // IMMEDIATE LOGOUT for security errors - don't attempt refresh
      if (['TOKEN_REUSE_DETECTED', 'DEVICE_MISMATCH', 'SESSION_REVOKED'].includes(errorCode)) {
        useAuthStore.getState().logout('Your session was terminated for security reasons.');
        return Promise.reject(error);
      }

      // Queue if already refreshing
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(() => axiosInstance(originalRequest));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const { session } = useAuthStore.getState();
        if (!session?.refreshToken) throw new Error('No refresh token');

        const deviceId = await getDeviceId();
        const response = await axios.post(`${config.API_BASE_URL}/v1/auth/refresh`, {
          refreshToken: session.refreshToken,
          deviceId,
        });

        useAuthStore.getState().updateSession({
          accessToken: response.data.accessToken,
          refreshToken: response.data.refreshToken,
          expiresAt: response.data.expiresAt,
        });

        processQueue(null);
        originalRequest.headers.Authorization = `Bearer ${response.data.accessToken}`;
        return axiosInstance(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError as Error);
        useAuthStore.getState().logout('Your session has expired. Please log in again.');
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);
```

### 6. Auth Store (Mobile)

```typescript
// store/auth.store.ts
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { secureStorage } from '@/lib/secure-storage';

interface AuthState {
  status: 'idle' | 'loading' | 'authenticated' | 'unauthenticated';
  user: User | null;
  session: Session | null;
  logoutMessage: string | null;

  setLoading: () => void;
  setAuthenticated: (user: User, session: Session) => void;
  updateSession: (session: Session) => void;
  logout: (message?: string) => void;
  clearLogoutMessage: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      status: 'idle',
      user: null,
      session: null,
      logoutMessage: null,

      setLoading: () => set({ status: 'loading' }),

      setAuthenticated: (user, session) => set({
        status: 'authenticated',
        user,
        session,
        logoutMessage: null,
      }),

      updateSession: (session) => set({ session }),

      logout: (message) => set({
        status: 'unauthenticated',
        user: null,
        session: null,
        logoutMessage: message || null,
      }),

      clearLogoutMessage: () => set({ logoutMessage: null }),
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => secureStorage),
      partialize: (state) => ({
        user: state.user,
        session: state.session,
        status: state.status === 'authenticated' ? 'authenticated' : 'unauthenticated',
      }),
    }
  )
);
```

---

## Commands

```bash
# Root level
npm install              # Install all workspaces
npm run dev:backend      # Start backend
npm run dev:mobile       # Start Expo
npm run test:backend     # Run backend tests
npm run test:mobile      # Run mobile tests
npm run test             # Run all tests
npm run prisma:generate  # Generate Prisma client
npm run prisma:migrate   # Run migrations
npm run prisma:seed      # Seed test user
```

---

## Checklist

### Milestone 1 (Core E2E)

- [ ] Backend runs, all endpoints respond
- [ ] Mobile runs, core flow works
- [ ] Login → Home → Onboarding → Submit → Status
- [ ] Theme toggle works
- [ ] No crashes on happy path

### Milestone 2 (Production Ready)

- [ ] Single device login (revoke old sessions)
- [ ] Device ID binding on login/refresh
- [ ] Token rotation on refresh
- [ ] Reuse detection → session revoked
- [ ] Refresh-then-retry works (tested)
- [ ] Security errors → immediate logout (no refresh attempt)
- [ ] Route guards work
- [ ] Session expiry shows message
- [ ] Submit validation returns fieldErrors
- [ ] Structured logging (no PII/tokens)

### Milestone 3 (Bonus - Pick ONE)

- [ ] Option B: Polling for verification status
  - Poll every 30 seconds when status is IN_PROGRESS
  - Stop on APPROVED/REJECTED
  - AppState-aware (pause when backgrounded)

---

## Security Summary

| Threat | Mitigation |
|--------|------------|
| Session sprawl | Single device login |
| Token theft (before refresh) | Reuse detection → revoke session |
| Token theft (different device) | Device ID binding |
| Long-lived tokens | Short access (10m), rotation on refresh |
| Password brute force | bcrypt slow hashing |
| Token brute force | High-entropy (48 bytes), HMAC lookup |

---

## Notes

- **Don't persist verification status** - backend is source of truth
- **Do persist onboarding draft** - user can resume
- **Do persist theme** - survives restart
- **Do persist session securely** - expo-secure-store, not AsyncStorage
- **Draft survives logout** - unless intentionally cleared
