/**
 * Utility functions for permission checking
 */

export interface PermissionData {
    module: string;
    resource: string;
    permissions: string;
    roles: string;
}

/**
 * Check if a user has a specific permission for a module
 * @param permissions - Array of permission objects
 * @param module - Module name (e.g., "Properties", "Jobs", "Quotes", "Invoices")
 * @param action - Action to check (e.g., "View", "Create", "Edit", "Delete")
 * @returns true if user has the permission, false otherwise
 */
export const hasPermission = (
    permissions: PermissionData[],
    module: string,
    action: string
): boolean => {
    if (!permissions || permissions.length === 0) {
        console.warn(`⚠️ hasPermission: No permissions array provided for ${module}/${action}`);
        return false;
    }

    console.log(`📌 hasPermission: Checking ${action} for ${module}`);
    console.log(`📌 Available modules:`, permissions.map(p => p.module));

    const modulePermission = permissions.find(
        p => p.module?.toLowerCase() === module?.toLowerCase()
    );

    if (!modulePermission) {
        console.warn(`⚠️ Module "${module}" not found in permissions. Available: ${permissions.map(p => p.module).join(', ')}`);
        return false;
    }

    if (!modulePermission.permissions) {
        console.warn(`⚠️ Module "${module}" has no permissions string`);
        return false;
    }

    // Check if the action is in the permissions string
    const hasPermissionResult = modulePermission.permissions.toLowerCase().includes(action.toLowerCase());
    console.log(`📌 "${module}" permissions: "${modulePermission.permissions}" - includes "${action}"? ${hasPermissionResult}`);
    return hasPermissionResult;
};

/**
 * Get all available actions for a module
 * @param permissions - Array of permission objects
 * @param module - Module name
 * @returns Array of available actions
 */
export const getAvailableActions = (
    permissions: PermissionData[],
    module: string
): string[] => {
    if (!permissions || permissions.length === 0) {
        return [];
    }

    const modulePermission = permissions.find(
        p => p.module?.toLowerCase() === module?.toLowerCase()
    );

    if (!modulePermission || !modulePermission.permissions) {
        return [];
    }

    // Parse permissions string and return as array
    return modulePermission.permissions
        .split(',')
        .map(p => p.trim().toLowerCase())
        .filter(p => p && p !== 'none');
};

/**
 * Check if user can create items in a module
 */
// export const canCreate = (permissions: PermissionData[], module: string): boolean => {
//     return hasPermission(permissions, module, 'Create');
// };

/**
 * Check if user can view items in a module
 */
// export const canView = (permissions: PermissionData[], module: string): boolean => {
//     return hasPermission(permissions, module, 'View');
// };

/**
 * Check if user can edit items in a module
 */
// export const canEdit = (permissions: PermissionData[], module: string): boolean => {
//     return hasPermission(permissions, module, 'Edit');
// };

/**
 * Check if user can delete items in a module
 */
// export const canDelete = (permissions: PermissionData[], module: string): boolean => {
//     return hasPermission(permissions, module, 'Delete');
// };

/**
 * Check if user can create items in a module
 */
export const canCreate = (permissions: string[], module: string): boolean => {
    return permissions.includes(module+"."+"create");
};

/**
 * Check if user can view items in a module
 */
export const canView = (permissions: string[], module: string): boolean => {
    return permissions.includes(module+"."+"view");
};

/**
 * Check if user can edit items in a module
 */
export const canEdit = (permissions: string[], module: string): boolean => {
    return permissions.includes(module+"."+"edit");
};

/**
 * Check if user can delete items in a module
 */
export const canDelete = (permissions: string[], module: string): boolean => {
    return permissions.includes(module+"."+"delete");
};

/**
 * Check if user can manage items in a module
 */
export const canManage = (permissions: string[], module: string): boolean => {
    return permissions.includes(module+"."+"manage");
};

/**
 * Check if user can manage items in a module
 */
export const canApprove = (permissions: string[], module: string): boolean => {
    return permissions.includes(module+"."+"approve");
};
