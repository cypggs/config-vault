import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

// GET /api/apps/[id]/environments - 列出应用的所有环境
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { data, error } = await supabase
    .from('environments')
    .select('*, config_versions(*)')
    .eq('app_id', id)
    .order('created_at', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

// POST /api/apps/[id]/environments - 创建环境
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const { name, description } = body;

  const { data: env, error: envError } = await supabase
    .from('environments')
    .insert({ app_id: id, name, description })
    .select()
    .single();

  if (envError) {
    return NextResponse.json({ error: envError.message }, { status: 500 });
  }

  // 创建初始空配置
  await supabase.from('config_versions').insert({
    app_id: id,
    env_id: env.id,
    version_number: 1,
    config_data: {},
    config_content: '{}',
    content_type: 'json',
    created_by: 'system',
    is_current: true,
    comment: '初始配置',
  });

  // 写入审计日志
  await supabase.from('audit_logs').insert({
    app_id: id,
    env_id: env.id,
    action: 'CREATE',
    target_type: 'env',
    target_id: env.id,
    new_data: env,
    changed_by: 'system',
    comment: `创建环境: ${name}`,
  });

  return NextResponse.json(env, { status: 201 });
}
