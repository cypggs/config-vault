-- ConfigVault Database Schema
-- 配置管理平台数据库初始化脚本

-- =====================================================
-- 1. apps (应用表)
-- =====================================================
CREATE TABLE IF NOT EXISTS apps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- =====================================================
-- 2. environments (环境表)
-- =====================================================
CREATE TABLE IF NOT EXISTS environments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  app_id UUID NOT NULL REFERENCES apps(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(app_id, name)
);

-- =====================================================
-- 3. config_versions (配置版本表)
-- =====================================================
CREATE TABLE IF NOT EXISTS config_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  app_id UUID NOT NULL REFERENCES apps(id) ON DELETE CASCADE,
  env_id UUID NOT NULL REFERENCES environments(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  config_data JSONB NOT NULL DEFAULT '{}',
  config_content TEXT DEFAULT '{}',
  content_type TEXT DEFAULT 'json',
  created_by TEXT NOT NULL DEFAULT 'system',
  created_at TIMESTAMPTZ DEFAULT now(),
  comment TEXT,
  is_current BOOLEAN DEFAULT false,
  UNIQUE(app_id, env_id, version_number)
);

-- =====================================================
-- 4. audit_logs (审计日志表)
-- =====================================================
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  app_id UUID REFERENCES apps(id) ON DELETE SET NULL,
  env_id UUID REFERENCES environments(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id UUID,
  old_data JSONB,
  new_data JSONB,
  changed_by TEXT NOT NULL DEFAULT 'system',
  changed_at TIMESTAMPTZ DEFAULT now(),
  comment TEXT,
  version_from INTEGER,
  version_to INTEGER
);

-- =====================================================
-- 5. Indexes
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_config_versions_app_env ON config_versions(app_id, env_id);
CREATE INDEX IF NOT EXISTS idx_config_versions_current ON config_versions(app_id, env_id, is_current);
CREATE INDEX IF NOT EXISTS idx_config_versions_version ON config_versions(app_id, env_id, version_number);
CREATE INDEX IF NOT EXISTS idx_audit_logs_app ON audit_logs(app_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_time ON audit_logs(changed_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_target ON audit_logs(target_type, target_id);

-- =====================================================
-- 6. RLS Policies
-- =====================================================
ALTER TABLE apps ENABLE ROW LEVEL SECURITY;
ALTER TABLE environments ENABLE ROW LEVEL SECURITY;
ALTER TABLE config_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all" ON apps;
DROP POLICY IF EXISTS "Allow all" ON environments;
DROP POLICY IF EXISTS "Allow all" ON config_versions;
DROP POLICY IF EXISTS "Allow all" ON audit_logs;

CREATE POLICY "Allow all" ON apps FOR ALL USING (true);
CREATE POLICY "Allow all" ON environments FOR ALL USING (true);
CREATE POLICY "Allow all" ON config_versions FOR ALL USING (true);
CREATE POLICY "Allow all" ON audit_logs FOR ALL USING (true);

-- =====================================================
-- 7. Triggers
-- =====================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS apps_updated_at ON apps;
CREATE TRIGGER apps_updated_at
  BEFORE UPDATE ON apps
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =====================================================
-- 8. Helper Functions
-- =====================================================

-- 获取下一个版本号
CREATE OR REPLACE FUNCTION get_next_version(p_app_id UUID, p_env_id UUID)
RETURNS INTEGER AS $$
DECLARE
  v_max INTEGER;
BEGIN
  SELECT COALESCE(MAX(version_number), 0) INTO v_max
  FROM config_versions
  WHERE app_id = p_app_id AND env_id = p_env_id;
  RETURN v_max + 1;
END;
$$ LANGUAGE plpgsql;

-- 写入审计日志
CREATE OR REPLACE FUNCTION write_audit_log(
  p_app_id UUID,
  p_env_id UUID,
  p_action TEXT,
  p_target_type TEXT,
  p_target_id UUID,
  p_old_data JSONB,
  p_new_data JSONB,
  p_changed_by TEXT,
  p_comment TEXT,
  p_version_from INTEGER,
  p_version_to INTEGER
)
RETURNS UUID AS $$
DECLARE
  v_id UUID;
BEGIN
  INSERT INTO audit_logs (
    app_id, env_id, action, target_type, target_id,
    old_data, new_data, changed_by, comment,
    version_from, version_to
  ) VALUES (
    p_app_id, p_env_id, p_action, p_target_type, p_target_id,
    p_old_data, p_new_data, p_changed_by, p_comment,
    p_version_from, p_version_to
  ) RETURNING id INTO v_id;
  RETURN v_id;
END;
$$ LANGUAGE plpgsql;
