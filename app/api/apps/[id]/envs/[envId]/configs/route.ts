import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

// GET /api/apps/[id]/envs/[envId]/configs - 列出配置版本历史
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; envId: string }> }
) {
  const { id, envId } = await params;
  const { data, error } = await supabase
    .from('config_versions')
    .select()
    .eq('app_id', id)
    .eq('env_id', envId)
    .order('version_number', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

// POST /api/apps/[id]/envs/[envId]/configs - 保存新配置
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; envId: string }> }
) {
  const { id, envId } = await params;
  const body = await request.json();
  const { config_data, config_content, content_type, comment, created_by = 'system' } = body;

  // 获取当前版本号
  const { data: currentVersion } = await supabase
    .from('config_versions')
    .select('version_number')
    .eq('app_id', id)
    .eq('env_id', envId)
    .order('version_number', { ascending: false })
    .limit(1)
    .single();

  const nextVersion = (currentVersion?.version_number || 0) + 1;

  // 获取旧配置用于审计
  const { data: oldConfig } = await supabase
    .from('config_versions')
    .select()
    .eq('app_id', id)
    .eq('env_id', envId)
    .eq('is_current', true)
    .maybeSingle();

  // 开始事务：将旧版本设为非当前，插入新版本
  // 先将所有当前版本设为 false
  await supabase
    .from('config_versions')
    .update({ is_current: false })
    .eq('app_id', id)
    .eq('env_id', envId);

  // 插入新版本
  const { data: newConfig, error } = await supabase
    .from('config_versions')
    .insert({
      app_id: id,
      env_id: envId,
      version_number: nextVersion,
      config_data: config_data || {},
      config_content: config_content || JSON.stringify(config_data || {}),
      content_type: content_type || 'json',
      created_by,
      is_current: true,
      comment: comment || `版本 ${nextVersion}`,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // 写入审计日志
  await supabase.from('audit_logs').insert({
    app_id: id,
    env_id: envId,
    action: 'UPDATE',
    target_type: 'config',
    target_id: newConfig.id,
    old_data: oldConfig || {},
    new_data: newConfig,
    changed_by: created_by,
    comment: comment || `保存新版本 ${nextVersion}`,
    version_from: oldConfig?.version_number || null,
    version_to: nextVersion,
  });

  return NextResponse.json(newConfig, { status: 201 });
}
