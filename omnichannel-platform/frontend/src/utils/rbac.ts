import { Role, User } from '../types';

export type BusinessRole =
  | 'SYSTEM_ADMIN'
  | 'AGENT_MANAGER'
  | 'AGENT'
  | 'MARKETING_MANAGER'
  | 'MARKETER';

export type FeatureKey =
  | 'dashboard'
  | 'customers'
  | 'conversations'
  | 'tickets'
  | 'campaigns'
  | 'loyalty'
  | 'knowledge'
  | 'chatbotData'
  | 'reports'
  | 'aiAnalyses'
  | 'settings'
  | 'systemHealth'
  | 'roleManagement'
  | 'userManagement'
  | 'dataManagement';

export type PermissionAction = 'view' | 'create' | 'update' | 'delete';

export type PermissionActions = {
  view: boolean;
  create: boolean;
  update: boolean;
  delete: boolean;
};

export type RolePermissionMatrix = Record<BusinessRole, Record<FeatureKey, PermissionActions>>;

export type ServerRolePermissionDto = {
  role: string;
  permissions: Array<{
    featureKey: string;
    canView: boolean;
    canCreate: boolean;
    canUpdate: boolean;
    canDelete: boolean;
  }>;
};

const PERMISSION_MATRIX_STORAGE_KEY = 'rbac_permission_matrix_v2';

export const BUSINESS_ROLES: BusinessRole[] = [
  'SYSTEM_ADMIN',
  'AGENT_MANAGER',
  'AGENT',
  'MARKETING_MANAGER',
  'MARKETER',
];

export const FEATURE_KEYS: FeatureKey[] = [
  'dashboard',
  'customers',
  'conversations',
  'tickets',
  'campaigns',
  'loyalty',
  'knowledge',
  'chatbotData',
  'reports',
  'aiAnalyses',
  'settings',
  'systemHealth',
  'roleManagement',
  'userManagement',
  'dataManagement',
];

export const ROLE_LABELS: Record<BusinessRole, string> = {
  SYSTEM_ADMIN: 'System Admin',
  AGENT_MANAGER: 'Agent Manager',
  AGENT: 'Agent',
  MARKETING_MANAGER: 'Marketing Manager',
  MARKETER: 'Marketer',
};

export const ROLE_DESCRIPTIONS: Record<BusinessRole, string> = {
  SYSTEM_ADMIN: 'Full control of all pages and platform settings.',
  AGENT_MANAGER: 'Manage support operations, agents and customer conversations.',
  AGENT: 'Handle daily support tickets and conversations.',
  MARKETING_MANAGER: 'Own campaign strategy, loyalty and analytics.',
  MARKETER: 'Execute campaigns and monitor marketing performance.',
};

export const FEATURE_LABELS: Record<FeatureKey, string> = {
  dashboard: 'Dashboard',
  customers: 'Customers',
  conversations: 'Conversations',
  tickets: 'Tickets',
  campaigns: 'Campaigns',
  loyalty: 'Loyalty',
  knowledge: 'Knowledge Base',
  chatbotData: 'Chatbot Data',
  reports: 'Reports',
  aiAnalyses: 'AI Analyses',
  settings: 'Settings',
  systemHealth: 'System Health',
  roleManagement: 'Role Management',
  userManagement: 'User Management',
  dataManagement: 'Data Management',
};

export const FEATURE_GROUPS: Array<{ title: string; features: FeatureKey[] }> = [
  {
    title: 'Core Operations',
    features: ['dashboard', 'customers', 'conversations', 'tickets'],
  },
  {
    title: 'Growth & Knowledge',
    features: ['campaigns', 'loyalty', 'knowledge', 'chatbotData'],
  },
  {
    title: 'Insights & Admin',
    features: ['reports', 'aiAnalyses', 'settings', 'systemHealth', 'roleManagement', 'userManagement', 'dataManagement'],
  },
];

const FEATURE_TO_SERVER: Record<FeatureKey, string> = {
  dashboard: 'DASHBOARD',
  customers: 'CUSTOMERS',
  conversations: 'CONVERSATIONS',
  tickets: 'TICKETS',
  campaigns: 'CAMPAIGNS',
  loyalty: 'LOYALTY',
  knowledge: 'KNOWLEDGE',
  chatbotData: 'CHATBOT_DATA',
  reports: 'REPORTS',
  aiAnalyses: 'AI_ANALYSES',
  settings: 'SETTINGS',
  systemHealth: 'SYSTEM_HEALTH',
  roleManagement: 'ROLE_MANAGEMENT',
  userManagement: 'USER_MANAGEMENT',
  dataManagement: 'DATA_MANAGEMENT',
};

const SERVER_TO_FEATURE = Object.entries(FEATURE_TO_SERVER).reduce((acc, [client, server]) => {
  acc[server] = client as FeatureKey;
  return acc;
}, {} as Record<string, FeatureKey>);

const DEFAULT_MATRIX: RolePermissionMatrix = {
  SYSTEM_ADMIN: buildRoleActions(() => ({ view: true, create: true, update: true, delete: true })),
  AGENT_MANAGER: buildRoleActions((feature) => {
    if (feature === 'dashboard' || feature === 'reports' || feature === 'aiAnalyses') {
      return { view: true, create: false, update: false, delete: false };
    }
    if (feature === 'customers') return { view: true, create: false, update: true, delete: false };
    if (feature === 'conversations' || feature === 'tickets' || feature === 'knowledge') {
      return { view: true, create: true, update: true, delete: false };
    }
    if (feature === 'userManagement') return { view: true, create: false, update: true, delete: false };
    return { view: false, create: false, update: false, delete: false };
  }),
  AGENT: buildRoleActions((feature) => {
    if (feature === 'dashboard' || feature === 'knowledge') {
      return { view: true, create: false, update: false, delete: false };
    }
    if (feature === 'customers') return { view: true, create: false, update: true, delete: false };
    if (feature === 'conversations' || feature === 'tickets') {
      return { view: true, create: true, update: true, delete: false };
    }
    return { view: false, create: false, update: false, delete: false };
  }),
  MARKETING_MANAGER: buildRoleActions((feature) => {
    if (feature === 'dashboard' || feature === 'reports' || feature === 'aiAnalyses') {
      return { view: true, create: false, update: false, delete: false };
    }
    if (feature === 'campaigns') return { view: true, create: true, update: true, delete: true };
    if (feature === 'loyalty') return { view: true, create: false, update: true, delete: false };
    if (feature === 'knowledge') return { view: true, create: true, update: true, delete: false };
    return { view: false, create: false, update: false, delete: false };
  }),
  MARKETER: buildRoleActions((feature) => {
    if (feature === 'dashboard' || feature === 'reports' || feature === 'knowledge') {
      return { view: true, create: false, update: false, delete: false };
    }
    if (feature === 'campaigns') return { view: true, create: true, update: true, delete: false };
    return { view: false, create: false, update: false, delete: false };
  }),
};

function buildRoleActions(factory: (feature: FeatureKey) => PermissionActions): Record<FeatureKey, PermissionActions> {
  return FEATURE_KEYS.reduce((acc, feature) => {
    acc[feature] = factory(feature);
    return acc;
  }, {} as Record<FeatureKey, PermissionActions>);
}

function cloneMatrix(matrix: RolePermissionMatrix): RolePermissionMatrix {
  return BUSINESS_ROLES.reduce((acc, role) => {
    acc[role] = FEATURE_KEYS.reduce((featureAcc, feature) => {
      featureAcc[feature] = { ...matrix[role][feature] };
      return featureAcc;
    }, {} as Record<FeatureKey, PermissionActions>);
    return acc;
  }, {} as RolePermissionMatrix);
}

export function getDefaultPermissionMatrix(): RolePermissionMatrix {
  return cloneMatrix(DEFAULT_MATRIX);
}

export function normalizeRole(role?: Role | string): BusinessRole {
  if (!role) return 'AGENT';

  const normalized = String(role).toUpperCase();
  if (normalized === 'SYSTEM_ADMIN' || normalized === 'AGENT_MANAGER' || normalized === 'AGENT' || normalized === 'MARKETING_MANAGER' || normalized === 'MARKETER') {
    return normalized as BusinessRole;
  }
  if (normalized === 'SUPER_ADMIN' || normalized === 'ADMIN') return 'SYSTEM_ADMIN';
  if (normalized === 'SUPERVISOR') return 'AGENT_MANAGER';
  if (normalized === 'READONLY') return 'MARKETER';
  if (normalized === 'MANAGER') return 'MARKETING_MANAGER';
  return 'AGENT';
}

export function getPermissionMatrix(): RolePermissionMatrix {
  try {
    const raw = localStorage.getItem(PERMISSION_MATRIX_STORAGE_KEY);
    if (!raw) return getDefaultPermissionMatrix();

    const parsed = JSON.parse(raw) as Partial<RolePermissionMatrix>;
    const fallback = getDefaultPermissionMatrix();

    return BUSINESS_ROLES.reduce((acc, role) => {
      acc[role] = FEATURE_KEYS.reduce((featureAcc, feature) => {
        const candidate = parsed[role]?.[feature];
        featureAcc[feature] = candidate
          ? {
            view: Boolean(candidate.view),
            create: Boolean(candidate.create),
            update: Boolean(candidate.update),
            delete: Boolean(candidate.delete),
          }
          : fallback[role][feature];
        return featureAcc;
      }, {} as Record<FeatureKey, PermissionActions>);
      return acc;
    }, {} as RolePermissionMatrix);
  } catch {
    return getDefaultPermissionMatrix();
  }
}

export function savePermissionMatrix(matrix: RolePermissionMatrix) {
  localStorage.setItem(PERMISSION_MATRIX_STORAGE_KEY, JSON.stringify(matrix));
}

export function resetPermissionMatrix() {
  localStorage.removeItem(PERMISSION_MATRIX_STORAGE_KEY);
}

export function cachePermissionMatrixFromApi(payload: ServerRolePermissionDto[]) {
  const matrix = getDefaultPermissionMatrix();

  payload.forEach((roleEntry) => {
    const role = normalizeRole(roleEntry.role);
    roleEntry.permissions.forEach((item) => {
      const feature = SERVER_TO_FEATURE[item.featureKey];
      if (!feature) return;
      matrix[role][feature] = {
        view: Boolean(item.canView),
        create: Boolean(item.canCreate),
        update: Boolean(item.canUpdate),
        delete: Boolean(item.canDelete),
      };
    });
  });

  savePermissionMatrix(matrix);
}

export function getEffectiveRoleForUser(user?: User | null): BusinessRole {
  if (!user) return 'AGENT';
  return normalizeRole(user.role);
}

export function canAccessAction(
  user: User | null | undefined,
  feature: FeatureKey,
  action: PermissionAction
): boolean {
  const role = getEffectiveRoleForUser(user);

  // SYSTEM_ADMIN has implicit full access to everything
  if (role === 'SYSTEM_ADMIN') {
    return true;
  }

  // Check user-level VCUD override first
  if (user?.id) {
    const userAccess = getUserPageAccess(user.id);
    if (userAccess.configured) {
      const actions = userAccess.access[feature];
      if (actions) return actions[action];
      return false;
    }
  }

  const matrix = getPermissionMatrix();
  return matrix[role][feature][action];
}

export function canAccessFeature(user: User | null | undefined, feature: FeatureKey): boolean {
  return canAccessAction(user, feature, 'view');
}

export function getRolePermissions(): Record<BusinessRole, FeatureKey[]> {
  const matrix = getPermissionMatrix();
  return BUSINESS_ROLES.reduce((acc, role) => {
    acc[role] = FEATURE_KEYS.filter((feature) => matrix[role][feature].view);
    return acc;
  }, {} as Record<BusinessRole, FeatureKey[]>);
}

export function getAllowedFeaturesForRole(role: BusinessRole): FeatureKey[] {
  return getRolePermissions()[role];
}

export function getActionForRoleFeature(
  matrix: RolePermissionMatrix,
  role: BusinessRole,
  feature: FeatureKey,
  action: PermissionAction
): boolean {
  return matrix[role][feature][action];
}

export function toApiRolePermissionsPayload(matrix: RolePermissionMatrix, role: BusinessRole) {
  return FEATURE_KEYS.map((feature) => ({
    featureKey: FEATURE_TO_SERVER[feature],
    canView: matrix[role][feature].view,
    canCreate: matrix[role][feature].create,
    canUpdate: matrix[role][feature].update,
    canDelete: matrix[role][feature].delete,
  }));
}

// ── User-level page access overrides ──────────────────────────────────────────

const USER_PAGE_ACCESS_PREFIX = 'user_page_access_';

export type UserPageAccessConfig = {
  configured: boolean;
  access: Record<FeatureKey, PermissionActions>;
};

export type ServerUserPageAccessDto = {
  userId: string;
  hasOverride: boolean;
  features: Array<{
    featureKey: string;
    canView: boolean;
    canCreate: boolean;
    canUpdate: boolean;
    canDelete: boolean;
  }>;
};

export function getUserPageAccess(userId: string): UserPageAccessConfig {
  try {
    const raw = localStorage.getItem(`${USER_PAGE_ACCESS_PREFIX}${userId}`);
    if (!raw) return { configured: false, access: {} as Record<FeatureKey, PermissionActions> };
    return JSON.parse(raw) as UserPageAccessConfig;
  } catch {
    return { configured: false, access: {} as Record<FeatureKey, PermissionActions> };
  }
}

export function setUserPageAccess(userId: string, config: UserPageAccessConfig) {
  localStorage.setItem(`${USER_PAGE_ACCESS_PREFIX}${userId}`, JSON.stringify(config));
}

export function clearUserPageAccessCache(userId: string) {
  localStorage.removeItem(`${USER_PAGE_ACCESS_PREFIX}${userId}`);
}

export function cacheUserPageAccessFromApi(userId: string, dto: ServerUserPageAccessDto) {
  if (!dto.hasOverride) {
    clearUserPageAccessCache(userId);
    return;
  }

  const access = FEATURE_KEYS.reduce((acc, key) => {
    acc[key] = { view: false, create: false, update: false, delete: false };
    return acc;
  }, {} as Record<FeatureKey, PermissionActions>);

  dto.features.forEach((f) => {
    const key = SERVER_TO_FEATURE[f.featureKey] as FeatureKey | undefined;
    if (key) {
      access[key] = {
        view: Boolean(f.canView),
        create: Boolean(f.canCreate),
        update: Boolean(f.canUpdate),
        delete: Boolean(f.canDelete),
      };
    }
  });

  setUserPageAccess(userId, { configured: true, access });
}

export function toApiUserPageAccessPayload(access: Record<FeatureKey, PermissionActions>) {
  return FEATURE_KEYS.map((feature) => ({
    featureKey: FEATURE_TO_SERVER[feature],
    canView: access[feature].view,
    canCreate: access[feature].create,
    canUpdate: access[feature].update,
    canDelete: access[feature].delete,
  }));
}
