import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

// GET /api/apps/[id] - 获取应用详情
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { data, error } = await supabase
    .from('apps')
    .select('*, environments(*)')
    .eq('id', id)
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

// PUT /api/apps/[id] - 更新应用
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  // 获取旧数据
  const { data: oldApp } = await supabase
    .from('apps')
    .select()
    .eq('id', id)
    .single();

  const { data, error } = await supabase
    .from('apps')
    .update(body)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // 写入审计日志
  await supabase.from('audit_logs').insert({
    app_id: id,
    action: 'UPDATE',
    target_type: 'app',
    target_id: id,
    old_data: oldApp,
    new_data: data,
    changed_by: 'system',
    comment: `更新应用: ${data.name}`,
  });

  return NextResponse.json(data);
}

// DELETE /api/apps/[id] - 删除应用
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  // 获取旧数据用于审计
  const { data: oldApp } = await supabase
    .from('apps')
    .select()
    .eq('id', id)
    .single();

  const { error } = await supabase
    .from('apps')
    .delete()
    .eq('id', id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // 写入审计日志
  await supabase.from('audit_logs').insert({
    app_id: id,
    action: 'DELETE',
    target_type: 'app',
    target_id: id,
    old_data: oldApp,
    changed_by: 'system',
    comment: `删除应用: ${oldApp?.name}`,
  });

  return NextResponse.json({ success: true });
}
