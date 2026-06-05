import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

// GET /api/apps - 列出所有应用
export async function GET() {
  const { data, error } = await supabase
    .from('apps')
    .select('*, environments(*)')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

// POST /api/apps - 创建应用
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { name, description } = body;

  // 创建应用
  const { data: app, error: appError } = await supabase
    .from('apps')
    .insert({ name, description })
    .select()
    .single();

  if (appError) {
    return NextResponse.json({ error: appError.message }, { status: 500 });
  }

  // 创建默认环境
  const defaultEnvs = ['dev', 'test', 'staging', 'prod'];
  const envInserts = defaultEnvs.map(envName => ({
    app_id: app.id,
    name: envName,
    description: `${envName} 环境`,
  }));

  const { data: envs, error: envError } = await supabase
    .from('environments')
    .insert(envInserts)
    .select();

  if (envError) {
    return NextResponse.json({ error: envError.message }, { status: 500 });
  }

  // 为每个环境创建初始空配置
  const configInserts = envs?.map(env => ({
    app_id: app.id,
    env_id: env.id,
    version_number: 1,
    config_data: {},
    config_content: '{}',
    content_type: 'json',
    created_by: 'system',
    is_current: true,
    comment: '初始配置',
  })) || [];

  const { error: configError } = await supabase
    .from('config_versions')
    .insert(configInserts);

  if (configError) {
    return NextResponse.json({ error: configError.message }, { status: 500 });
  }

  // 写入审计日志
  await supabase.from('audit_logs').insert({
    app_id: app.id,
    action: 'CREATE',
    target_type: 'app',
    target_id: app.id,
    new_data: app,
    changed_by: 'system',
    comment: `创建应用: ${name}`,
  });

  return NextResponse.json({ ...app, environments: envs }, { status: 201 });
}
