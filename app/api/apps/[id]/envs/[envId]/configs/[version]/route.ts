import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

// GET /api/apps/[id]/envs/[envId]/configs/[version] - 获取指定版本
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; envId: string; version: string }> }
) {
  const { id, envId, version } = await params;
  const versionNum = parseInt(version, 10);

  if (isNaN(versionNum)) {
    return NextResponse.json({ error: 'Invalid version number' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('config_versions')
    .select()
    .eq('app_id', id)
    .eq('env_id', envId)
    .eq('version_number', versionNum)
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}
