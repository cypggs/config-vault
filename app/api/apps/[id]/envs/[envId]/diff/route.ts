import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

// GET /api/apps/[id]/envs/[envId]/diff?from=v1&to=v2 - 对比两个版本
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; envId: string }> }
) {
  const { id, envId } = await params;
  const searchParams = request.nextUrl.searchParams;
  const fromVersion = parseInt(searchParams.get('from') || '0', 10);
  const toVersion = parseInt(searchParams.get('to') || '0', 10);

  if (!fromVersion || !toVersion) {
    return NextResponse.json({ error: 'Missing from or to version' }, { status: 400 });
  }

  const { data: fromConfig, error: fromError } = await supabase
    .from('config_versions')
    .select()
    .eq('app_id', id)
    .eq('env_id', envId)
    .eq('version_number', fromVersion)
    .single();

  const { data: toConfig, error: toError } = await supabase
    .from('config_versions')
    .select()
    .eq('app_id', id)
    .eq('env_id', envId)
    .eq('version_number', toVersion)
    .single();

  if (fromError || toError) {
    return NextResponse.json(
      { error: 'One or both versions not found' },
      { status: 404 }
    );
  }

  return NextResponse.json({
    from: fromConfig,
    to: toConfig,
  });
}
