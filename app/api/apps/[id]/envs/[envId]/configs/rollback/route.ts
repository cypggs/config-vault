import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

// POST /api/apps/[id]/envs/[envId]/configs/rollback - 回滚到指定版本
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; envId: string }> }
) {
  const { id, envId } = await params;
  const body = await request.json();
  const { version_number, comment, created_by = 'system' } = body;

  // 获取要回滚到的版本
  const { data: targetVersion, error: targetError } = await supabase
    .from('config_versions')
    .select()
    .eq('app_id', id)
    .eq('env_id', envId)
    .eq('version_number', version_number)
    .single();

  if (targetError || !targetVersion) {
    return NextResponse.json({ error: 'Target version not found' }, { status: 404 });
  }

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

  // 获取当前配置用于审计
  const { data: oldConfig } = await supabase
    .from('config_versions')
    .select()
    .eq('app_id', id)
    .eq('env_id', envId)
    .eq('is_current', true)
    .maybeSingle();

  // 将所有当前版本设为非当前
  await supabase
    .from('config_versions')
    .update({ is_current: false })
    .eq('app_id', id)
    .eq('env_id', envId);

  // 复制目标版本数据为新版本
  const { data: newConfig, error } = await supabase
    .from('config_versions')
    .insert({
      app_id: id,
      env_id: envId,
      version_number: nextVersion,
      config_data: targetVersion.config_data,
      config_content: targetVersion.config_content,
      content_type: targetVersion.content_type,
      created_by,
      is_current: true,
      comment: comment || `回滚到版本 ${version_number}`,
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
    action: 'ROLLBACK',
    target_type: 'config',
    target_id: newConfig.id,
    old_data: oldConfig || {},
    new_data: newConfig,
    changed_by: created_by,
    comment: comment || `回滚到版本 ${version_number}`,
    version_from: oldConfig?.version_number || null,
    version_to: nextVersion,
  });

  return NextResponse.json(newConfig, { status: 201 });
}
