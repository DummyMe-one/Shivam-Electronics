import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { Permission, Role } from '../lib/permissions';
import { ROLE_PERMISSIONS, ROLES } from '../lib/permissions';

export interface UserProfile {
  id: string;
  email: string;
  name: string | null;
  role: Role | null;
  permissions: Permission[];
  status: 'ACTIVE' | 'INVITED' | 'SUSPENDED' | 'DISABLED';
}

const isTableMissingError = (error: { code?: string; message?: string } | null): boolean => {
  if (!error) return false;
  if (error.code === '42P01' || error.code === 'PGRST204' || error.code === 'PGRST205') return true;
  const message = (error.message ?? '').toLowerCase();
  return message.includes('does not exist') || message.includes('could not find the table');
};

export const usersApi = {
  // Get current user profile with permissions
  async getCurrentUserProfile(): Promise<{ success: boolean; data?: UserProfile; error?: string }> {
    if (!isSupabaseConfigured()) {
      return { success: false, error: 'Supabase not configured' };
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, error: 'Not authenticated' };
      }

      const { data: profile, error: profileError } = await supabase
        .from('users')
        .select(`id, email, name, status, roles(id, name)`)
        .eq('id', user.id)
        .single();

      if (profileError) {
        if (isTableMissingError(profileError)) {
          return {
            success: true,
            data: {
              id: user.id,
              email: user.email || '',
              name: null,
              role: null,
              permissions: [],
              status: 'ACTIVE',
            },
          };
        }
        if (profileError.code !== 'PGRST116') {
          return { success: false, error: profileError.message };
        }
        return {
          success: true,
          data: {
            id: user.id,
            email: user.email || '',
            name: user.user_metadata?.full_name ?? null,
            role: null,
            permissions: [],
            status: 'ACTIVE',
          },
        };
      }

      const roleRelation = (profile as { roles?: { name?: string } | { name?: string }[] | null }).roles;
      const roleName = Array.isArray(roleRelation) ? roleRelation[0]?.name : roleRelation?.name;
      const status = profile.status as UserProfile['status'];
      const role = status === 'ACTIVE' && roleName && roleName in ROLE_PERMISSIONS ? roleName as Role : null;

      return {
        success: true,
        data: {
          id: profile.id,
          email: profile.email,
          name: profile.name,
          role,
          permissions: role ? ROLE_PERMISSIONS[role] : [],
          status,
        },
      };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },

  // Get all users (admin only)
  async getAllUsers(): Promise<{ success: boolean; data?: any[]; error?: string }> {
    if (!isSupabaseConfigured()) {
      return { success: false, error: 'Supabase not configured' };
    }

    try {
      const { data, error } = await supabase
        .from('users')
        .select(`id, email, name, status, last_login, created_at, roles(id, name)`)
        .order('created_at', { ascending: false });

      if (error) {
        if (isTableMissingError(error)) return { success: true, data: [] };
        return { success: false, error: error.message };
      }

      return { success: true, data: data || [] };
    } catch (err: any) {
      return { success: true, data: [] };
    }
  },

  // Update user role
  async updateUserRole(userId: string, roleId: string): Promise<{ success: boolean; error?: string }> {
    if (!isSupabaseConfigured()) return { success: false, error: 'Supabase not configured' };

    try {
      const { error } = await supabase
        .from('users')
        .update({ role_id: roleId })
        .eq('id', userId);

      if (error) {
        if (isTableMissingError(error)) return { success: true };
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Update user status
  async updateUserStatus(userId: string, status: string): Promise<{ success: boolean; error?: string }> {
    if (!isSupabaseConfigured()) return { success: false, error: 'Supabase not configured' };

    try {
      const { error } = await supabase
        .from('users')
        .update({ status })
        .eq('id', userId);

      if (error) {
        if (isTableMissingError(error)) return { success: true };
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Get all roles
  async getRoles(): Promise<{ success: boolean; data?: any[]; error?: string }> {
    if (!isSupabaseConfigured()) {
      return { success: false, error: 'Supabase not configured' };
    }

    try {
      const { data, error } = await supabase
        .from('roles')
        .select('*')
        .order('name');

      if (error) {
        if (isTableMissingError(error)) {
          // Return default roles if table doesn't exist
          const defaultRoles = Object.entries(ROLES).map(([key, name]) => ({
            id: key.toLowerCase(),
            name,
            description: '',
            is_system: true,
          }));
          return { success: true, data: defaultRoles };
        }
        return { success: false, error: error.message };
      }

      return { success: true, data: data || [] };
    } catch (err: any) {
      return { success: true, data: [] };
    }
  },

  // Log audit event
  async logAuditEvent(
    action: string,
    module: string,
    objectType?: string,
    objectId?: string,
    details?: any
  ): Promise<void> {
    if (!isSupabaseConfigured()) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase.from('audit_logs').insert({
        user_id: user.id,
        user_email: user.email,
        action,
        module,
        object_type: objectType,
        object_id: objectId,
        details,
      });

      // Silently fail if table doesn't exist
      if (error && !isTableMissingError(error)) {
        console.error('Failed to log audit event:', error.message);
      }
    } catch (error) {
      // Silently fail - audit logging is not critical
      console.error('Failed to log audit event:', error);
    }
  },

  // Get audit logs
  async getAuditLogs(limit: number = 100): Promise<{ success: boolean; data?: any[]; error?: string }> {
    if (!isSupabaseConfigured()) {
      return { success: false, error: 'Supabase not configured' };
    }

    try {
      const { data, error } = await supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        if (isTableMissingError(error)) return { success: true, data: [] };
        return { success: false, error: error.message };
      }

      return { success: true, data: data || [] };
    } catch (err: any) {
      return { success: true, data: [] };
    }
  },
};
