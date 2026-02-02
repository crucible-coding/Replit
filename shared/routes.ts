import { z } from 'zod';
import { insertChallengeSchema, insertSubmissionSchema, challenges, submissions } from './schema';

// ============================================
// SHARED ERROR SCHEMAS
// ============================================
export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

// ============================================
// API CONTRACT
// ============================================
export const api = {
  challenges: {
    list: {
      method: 'GET' as const,
      path: '/api/challenges',
      responses: {
        200: z.array(z.custom<typeof challenges.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/challenges/:id',
      responses: {
        200: z.custom<typeof challenges.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/challenges',
      input: insertChallengeSchema,
      responses: {
        201: z.custom<typeof challenges.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
  submissions: {
    list: {
      method: 'GET' as const,
      path: '/api/submissions', // Optional query param ?userId=...
      responses: {
        200: z.array(z.custom<typeof submissions.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/submissions',
      input: insertSubmissionSchema,
      responses: {
        201: z.custom<typeof submissions.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    // Admin only: grade submission
    update: {
      method: 'PATCH' as const,
      path: '/api/submissions/:id',
      input: z.object({
        status: z.enum(['approved', 'rejected']),
        feedback: z.string().optional(),
      }),
      responses: {
        200: z.custom<typeof submissions.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
  },
  leaderboard: {
    list: {
      method: 'GET' as const,
      path: '/api/leaderboard',
      responses: {
        200: z.array(z.object({
          username: z.string(),
          totalPoints: z.number(),
          rank: z.number(),
        })),
      },
    },
  }
};

// ============================================
// REQUIRED: buildUrl helper
// ============================================
export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

// ============================================
// TYPE HELPERS
// ============================================
export type ChallengeInput = z.infer<typeof api.challenges.create.input>;
export type SubmissionInput = z.infer<typeof api.submissions.create.input>;
export type CreateChallengeRequest = z.infer<typeof api.challenges.create.input>;
