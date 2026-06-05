import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

// GET /api/audit-logs - 查询审计日志
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const appId = searchParams.get('appId');
  const envId = searchParams.get('envId');
  const action = searchParams.get('action');
  const targetType = searchParams.get('targetType');
  const limit = parseInt(searchParams.get('limit') || '100', 10);
  const offset = parseInt(searchParams.get('offset') || '0', 10);

  let query = supabase
    .from('audit_logs')
    .select('*', { count: 'exact' })
    .order('changed_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (appId) {
    query = query.eq('app_id', appId);
  }
  if (envId) {
    query = query.eq('env_id', envId);
  }
  if (action) {
    query = query.eq('action', action);
  }
  if (targetType) {
    query = query.eq('target_type', targetType);
  }

  const { data, error, count } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data, count, limit, offset });
}
