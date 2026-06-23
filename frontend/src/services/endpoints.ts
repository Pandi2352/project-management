/**
 * Central registry of all backend API endpoints.
 * Keep every URL/path here so services never hard-code strings and routes are
 * easy to audit or change in one place.
 */
export const API_ENDPOINTS = {
  health: '/health',

  auth: {
    login: '/auth/login',
    logout: '/auth/logout',
    me: '/auth/me',
    forgotPassword: '/auth/forgot-password',
    resetPassword: '/auth/reset-password',
  },

  users: {
    base: '/users',
    stats: '/users/stats',
    byId: (id: string) => `/users/${id}`,
    status: (id: string) => `/users/${id}/status`,
  },

  roles: {
    base: '/roles',
    byId: (id: string) => `/roles/${id}`,
  },

  permissions: '/permissions',

  profile: {
    base: '/profile',
    changePassword: '/profile/change-password',
  },

  invitations: {
    base: '/invitations',
    verify: '/invitations/verify',
    accept: '/invitations/accept',
    resend: (id: string) => `/invitations/${id}/resend`,
    byId: (id: string) => `/invitations/${id}`,
  },

  projects: {
    base: '/projects',
    stats: '/projects/stats',
    byId: (id: string) => `/projects/${id}`,
  },

  contacts: {
    base: '/contacts',
    byId: (id: string) => `/contacts/${id}`,
  },

  epics: {
    base: '/epics',
    byId: (id: string) => `/epics/${id}`,
  },

  stories: {
    base: '/stories',
    byId: (id: string) => `/stories/${id}`,
  },

  sprints: {
    base: '/sprints',
    byId: (id: string) => `/sprints/${id}`,
    start: (id: string) => `/sprints/${id}/start`,
    complete: (id: string) => `/sprints/${id}/complete`,
  },

  settings: {
    base: '/settings',
  },

  teams: {
    base: '/teams',
    byId: (id: string) => `/teams/${id}`,
  },

  techTalk: {
    base: '/tech-talk',
    byId: (id: string) => `/tech-talk/${id}`,
    like: (id: string) => `/tech-talk/${id}/like`,
    unlike: (id: string) => `/tech-talk/${id}/unlike`,
    publish: (id: string) => `/tech-talk/${id}/publish`,
    generate: '/tech-talk/generate',
    trending: '/tech-talk/trending',
    askAi: (id: string) => `/tech-talk/${id}/ask-ai`,
    suggestedQuestions: (id: string) => `/tech-talk/${id}/suggested-questions`,
  },

  kudos: {
    base: '/kudos',
    byId: (id: string) => `/kudos/${id}`,
    receivedMe: '/kudos/received/me',
    sentMe: '/kudos/sent/me',
    gifSearch: (q: string) => `/kudos/gif-search?q=${encodeURIComponent(q)}`,
  },

  search: {
    tasks: '/tasks/search',
    bugs: '/bugs/search',
  },

  savedFilters: {
    base: '/saved-filters',
    byId: (id: string) => `/saved-filters/${id}`,
  },

  releases: {
    base: '/releases',
    byId: (id: string) => `/releases/${id}`,
  },
} as const;

/** Endpoints that should NOT trigger an auth redirect on a 401. */
export const PUBLIC_AUTH_PATHS = [
  API_ENDPOINTS.auth.login,
  API_ENDPOINTS.invitations.verify,
  API_ENDPOINTS.invitations.accept,
];
