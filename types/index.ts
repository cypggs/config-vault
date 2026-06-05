export interface App {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface Environment {
  id: string;
  app_id: string;
  name: string;
  description: string | null;
  created_at: string;
}

export interface ConfigVersion {
  id: string;
  app_id: string;
  env_id: string;
  version_number: number;
  config_data: Record<string, unknown>;
  config_content: string;
  content_type: string;
  created_by: string;
  created_at: string;
  comment: string | null;
  is_current: boolean;
}

export interface AuditLog {
  id: string;
  app_id: string | null;
  env_id: string | null;
  action: string;
  target_type: string;
  target_id: string | null;
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  changed_by: string;
  changed_at: string;
  comment: string | null;
  version_from: number | null;
  version_to: number | null;
}

export type ContentType = 'json' | 'yaml' | 'env' | 'properties';

export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'ROLLBACK';
export type TargetType = 'app' | 'env' | 'config';
