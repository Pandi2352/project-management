/**
 * Permission catalogue. Permissions are `resource:action` strings assigned to
 * roles. `*` is a wildcard meaning "all permissions" (Super Admin).
 */
export const PERMISSIONS = {
  ALL: '*',

  USER_INVITE: 'user:invite',
  USER_READ: 'user:read',
  USER_UPDATE: 'user:update',
  USER_DELETE: 'user:delete',

  ROLE_READ: 'role:read',
  ROLE_MANAGE: 'role:manage',

  PROJECT_CREATE: 'project:create',
  PROJECT_READ_ALL: 'project:read:all',
  PROJECT_READ_OWN: 'project:read:own',
  PROJECT_UPDATE: 'project:update',
  PROJECT_DELETE: 'project:delete',

  CONTACT_READ: 'contact:read',
  CONTACT_CREATE: 'contact:create',
  CONTACT_UPDATE: 'contact:update',
  CONTACT_DELETE: 'contact:delete',

  TEAM_READ: 'team:read',
  TEAM_CREATE: 'team:create',
  TEAM_UPDATE: 'team:update',
  TEAM_DELETE: 'team:delete',

  TECHTALK_CREATE: 'techtalk:create',
  TECHTALK_READ: 'techtalk:read',
  TECHTALK_UPDATE: 'techtalk:update',
  TECHTALK_DELETE: 'techtalk:delete',

  KUDOS_CREATE: 'kudos:create',
  KUDOS_READ: 'kudos:read',
  KUDOS_DELETE: 'kudos:delete',
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

/** Human-readable catalogue of permissions, grouped by resource (for the UI). */
export const PERMISSION_CATALOG: {
  key: string;
  description: string;
  group: string;
}[] = [
  { key: PERMISSIONS.USER_INVITE, description: 'Invite new users', group: 'Users' },
  { key: PERMISSIONS.USER_READ, description: 'View users', group: 'Users' },
  { key: PERMISSIONS.USER_UPDATE, description: 'Update users', group: 'Users' },
  { key: PERMISSIONS.USER_DELETE, description: 'Delete users', group: 'Users' },
  { key: PERMISSIONS.ROLE_READ, description: 'View roles & permissions', group: 'Roles' },
  { key: PERMISSIONS.ROLE_MANAGE, description: 'Create, edit and delete roles', group: 'Roles' },
  { key: PERMISSIONS.PROJECT_CREATE, description: 'Create projects', group: 'Projects' },
  { key: PERMISSIONS.PROJECT_READ_ALL, description: 'View all projects', group: 'Projects' },
  { key: PERMISSIONS.PROJECT_READ_OWN, description: 'View own / assigned projects', group: 'Projects' },
  { key: PERMISSIONS.PROJECT_UPDATE, description: 'Update projects', group: 'Projects' },
  { key: PERMISSIONS.PROJECT_DELETE, description: 'Delete projects', group: 'Projects' },

  { key: PERMISSIONS.CONTACT_READ, description: 'View contacts', group: 'Contacts' },
  { key: PERMISSIONS.CONTACT_CREATE, description: 'Create contacts', group: 'Contacts' },
  { key: PERMISSIONS.CONTACT_UPDATE, description: 'Update contacts', group: 'Contacts' },
  { key: PERMISSIONS.CONTACT_DELETE, description: 'Delete contacts', group: 'Contacts' },

  { key: PERMISSIONS.TEAM_READ, description: 'View teams', group: 'Teams' },
  { key: PERMISSIONS.TEAM_CREATE, description: 'Create teams', group: 'Teams' },
  { key: PERMISSIONS.TEAM_UPDATE, description: 'Update teams', group: 'Teams' },
  { key: PERMISSIONS.TEAM_DELETE, description: 'Delete teams', group: 'Teams' },

  { key: PERMISSIONS.TECHTALK_READ, description: 'View tech talk posts', group: 'Tech Talk' },
  { key: PERMISSIONS.TECHTALK_CREATE, description: 'Create tech talk posts', group: 'Tech Talk' },
  { key: PERMISSIONS.TECHTALK_UPDATE, description: 'Update tech talk posts', group: 'Tech Talk' },
  { key: PERMISSIONS.TECHTALK_DELETE, description: 'Delete tech talk posts', group: 'Tech Talk' },

  { key: PERMISSIONS.KUDOS_CREATE, description: 'Send kudos', group: 'Kudos' },
  { key: PERMISSIONS.KUDOS_READ, description: 'View kudos', group: 'Kudos' },
  { key: PERMISSIONS.KUDOS_DELETE, description: 'Delete kudos', group: 'Kudos' },
];

/** Set of all known permission keys (for validating role definitions). */
export const ALL_PERMISSION_KEYS = PERMISSION_CATALOG.map((p) => p.key);

export const ROLE_KEYS = [
  'SUPER_ADMIN',
  'ADMIN',
  'MANAGER',
  'TEAM_LEAD',
  'DEVELOPER',
  'QA',
  'VIEWER',
] as const;

export type RoleKey = (typeof ROLE_KEYS)[number];

/** Seeded system roles and their default permissions. */
export const SYSTEM_ROLES: {
  key: RoleKey;
  name: string;
  description: string;
  permissions: string[];
}[] = [
  {
    key: 'SUPER_ADMIN',
    name: 'Super Admin',
    description: 'Full access to everything, including managing admins.',
    permissions: [PERMISSIONS.ALL],
  },
  {
    key: 'ADMIN',
    name: 'Admin',
    description: 'Manage users, roles and all projects.',
    permissions: [
      PERMISSIONS.USER_INVITE,
      PERMISSIONS.USER_READ,
      PERMISSIONS.USER_UPDATE,
      PERMISSIONS.USER_DELETE,
      PERMISSIONS.ROLE_READ,
      PERMISSIONS.ROLE_MANAGE,
      PERMISSIONS.PROJECT_CREATE,
      PERMISSIONS.PROJECT_READ_ALL,
      PERMISSIONS.PROJECT_UPDATE,
      PERMISSIONS.PROJECT_DELETE,
      PERMISSIONS.CONTACT_READ,
      PERMISSIONS.CONTACT_CREATE,
      PERMISSIONS.CONTACT_UPDATE,
      PERMISSIONS.CONTACT_DELETE,
      PERMISSIONS.TEAM_READ,
      PERMISSIONS.TEAM_CREATE,
      PERMISSIONS.TEAM_UPDATE,
      PERMISSIONS.TEAM_DELETE,
      PERMISSIONS.TECHTALK_READ,
      PERMISSIONS.TECHTALK_CREATE,
      PERMISSIONS.TECHTALK_UPDATE,
      PERMISSIONS.TECHTALK_DELETE,
      PERMISSIONS.KUDOS_CREATE,
      PERMISSIONS.KUDOS_READ,
      PERMISSIONS.KUDOS_DELETE,
    ],
  },
  {
    key: 'MANAGER',
    name: 'Manager',
    description: 'See all projects and manage them; read users.',
    permissions: [
      PERMISSIONS.USER_READ,
      PERMISSIONS.PROJECT_CREATE,
      PERMISSIONS.PROJECT_READ_ALL,
      PERMISSIONS.PROJECT_UPDATE,
      PERMISSIONS.CONTACT_READ,
      PERMISSIONS.CONTACT_CREATE,
      PERMISSIONS.CONTACT_UPDATE,
      PERMISSIONS.CONTACT_DELETE,
      PERMISSIONS.TEAM_READ,
      PERMISSIONS.TEAM_CREATE,
      PERMISSIONS.TEAM_UPDATE,
      PERMISSIONS.TECHTALK_READ,
      PERMISSIONS.TECHTALK_CREATE,
      PERMISSIONS.KUDOS_CREATE,
      PERMISSIONS.KUDOS_READ,
      PERMISSIONS.KUDOS_DELETE,
    ],
  },
  {
    key: 'TEAM_LEAD',
    name: 'Team Lead',
    description: 'Create and manage projects; see all projects.',
    permissions: [
      PERMISSIONS.USER_READ,
      PERMISSIONS.PROJECT_CREATE,
      PERMISSIONS.PROJECT_READ_ALL,
      PERMISSIONS.PROJECT_UPDATE,
      PERMISSIONS.CONTACT_READ,
      PERMISSIONS.CONTACT_CREATE,
      PERMISSIONS.CONTACT_UPDATE,
      PERMISSIONS.TECHTALK_READ,
      PERMISSIONS.TECHTALK_CREATE,
      PERMISSIONS.KUDOS_CREATE,
      PERMISSIONS.KUDOS_READ,
      PERMISSIONS.KUDOS_DELETE,
    ],
  },
  {
    key: 'DEVELOPER',
    name: 'Developer',
    description: 'See and update own / assigned projects.',
    permissions: [
      PERMISSIONS.PROJECT_READ_OWN, 
      PERMISSIONS.PROJECT_UPDATE,
      PERMISSIONS.CONTACT_READ,
      PERMISSIONS.TECHTALK_READ,
      PERMISSIONS.TECHTALK_CREATE,
      PERMISSIONS.KUDOS_CREATE,
      PERMISSIONS.KUDOS_READ,
    ],
  },
  {
    key: 'QA',
    name: 'QA',
    description: 'See own / assigned projects.',
    permissions: [
      PERMISSIONS.PROJECT_READ_OWN,
      PERMISSIONS.CONTACT_READ,
      PERMISSIONS.TECHTALK_READ,
    ],
  },
  {
    key: 'VIEWER',
    name: 'Viewer',
    description: 'Read-only access to all projects.',
    permissions: [
      PERMISSIONS.PROJECT_READ_ALL,
      PERMISSIONS.CONTACT_READ,
      PERMISSIONS.TECHTALK_READ,
      PERMISSIONS.KUDOS_CREATE,
      PERMISSIONS.KUDOS_READ,
    ],
  },
];
