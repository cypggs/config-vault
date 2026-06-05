'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { App, Environment, ConfigVersion } from '@/types';
import {
  ArrowLeft,
  Save,
  RotateCcw,
  GitCompare,
  Clock,
  Check,
  ChevronDown,
  User,
  FileText,
  AlertTriangle,
  X,
  Code,
  Hash,
  Tag,
  Send,
} from 'lucide-react';
import Link from 'next/link';

export default function AppDetailPage() {
  const params = useParams();
  const router = useRouter();
  const appId = params.id as string;

  const [app, setApp] = useState<App | null>(null);
  const [envs, setEnvs] = useState<Environment[]>([]);
  const [versions, setVersions] = useState<ConfigVersion[]>([]);
  const [currentVersion, setCurrentVersion] = useState<ConfigVersion | null>(null);
  const [activeEnv, setActiveEnv] = useState<string>('');
  const [configContent, setConfigContent] = useState('');
  const [contentType, setContentType] = useState('json');
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Diff state
  const [showDiff, setShowDiff] = useState(false);
  const [diffFrom, setDiffFrom] = useState<number>(0);
  const [diffTo, setDiffTo] = useState<number>(0);
  const [diffResult, setDiffResult] = useState<{
    from: ConfigVersion;
    to: ConfigVersion;
  } | null>(null);

  // Rollback state
  const [showRollback, setShowRollback] = useState(false);
  const [rollbackVersion, setRollbackVersion] = useState<number>(0);
  const [rollbackComment, setRollbackComment] = useState('');

  const fetchApp = useCallback(async () => {
    try {
      const [appRes, envRes] = await Promise.all([
        fetch(`/api/apps/${appId}`),
        fetch(`/api/apps/${appId}/environments`),
      ]);
      const appData = await appRes.json();
      const envData = await envRes.json();
      setApp(appData);
      setEnvs(envData);
      if (envData.length > 0 && !activeEnv) {
        setActiveEnv(envData[0].id);
      }
    } catch (err) {
      console.error('Failed to fetch app:', err);
    }
  }, [appId, activeEnv]);

  const fetchVersions = useCallback(async () => {
    if (!activeEnv) return;
    try {
      const res = await fetch(`/api/apps/${appId}/envs/${activeEnv}/configs`);
      const data = await res.json();
      setVersions(data);
      const current = data.find((v: ConfigVersion) => v.is_current);
      setCurrentVersion(current || data[0]);
      if (current) {
        setConfigContent(current.config_content || JSON.stringify(current.config_data, null, 2));
        setContentType(current.content_type || 'json');
      }
    } catch (err) {
      console.error('Failed to fetch versions:', err);
    }
  }, [appId, activeEnv]);

  useEffect(() => {
    fetchApp().then(() => setLoading(false));
  }, [fetchApp]);

  useEffect(() => {
    if (activeEnv) {
      fetchVersions();
    }
  }, [activeEnv, fetchVersions]);

  const handleSave = async () => {
    if (!activeEnv) return;
    setSaving(true);
    try {
      let configData = {};
      try {
        configData = JSON.parse(configContent);
      } catch {
        // If not valid JSON, store as raw text
        configData = {};
      }

      const res = await fetch(`/api/apps/${appId}/envs/${activeEnv}/configs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          config_data: configData,
          config_content: configContent,
          content_type: contentType,
          comment: comment || `版本更新`,
          created_by: 'admin',
        }),
      });

      if (res.ok) {
        setComment('');
        fetchVersions();
      }
    } catch (err) {
      console.error('Failed to save:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleDiff = async () => {
    if (!diffFrom || !diffTo || diffFrom === diffTo) return;
    try {
      const res = await fetch(
        `/api/apps/${appId}/envs/${activeEnv}/diff?from=${diffFrom}&to=${diffTo}`
      );
      const data = await res.json();
      setDiffResult(data);
      setShowDiff(true);
    } catch (err) {
      console.error('Failed to diff:', err);
    }
  };

  const handleRollback = async () => {
    if (!rollbackVersion) return;
    try {
      const res = await fetch(`/api/apps/${appId}/envs/${activeEnv}/configs/rollback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version_number: rollbackVersion,
          comment: rollbackComment || `回滚到版本 ${rollbackVersion}`,
          created_by: 'admin',
        }),
      });

      if (res.ok) {
        setShowRollback(false);
        setRollbackVersion(0);
        setRollbackComment('');
        fetchVersions();
      }
    } catch (err) {
      console.error('Failed to rollback:', err);
    }
  };

  const loadVersion = (version: ConfigVersion) => {
    setConfigContent(version.config_content || JSON.stringify(version.config_data, null, 2));
    setContentType(version.content_type || 'json');
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Link
          href="/"
          className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{app?.name}</h1>
          {app?.description && (
            <p className="text-slate-500 mt-0.5">{app.description}</p>
          )}
        </div>
      </div>

      {/* Environment Tabs */}
      <div className="flex items-center gap-2 mb-6 border-b border-slate-200">
        {envs.map((env) => (
          <button
            key={env.id}
            onClick={() => setActiveEnv(env.id)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeEnv === env.id
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            {env.name}
          </button>
        ))}
      </div>

      {activeEnv && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Config Editor */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Code className="w-4 h-4 text-slate-400" />
                  <span className="text-sm font-medium text-slate-700">配置编辑器</span>
                  <span className="text-xs px-2 py-0.5 bg-slate-100 rounded text-slate-500">
                    v{currentVersion?.version_number || 0}
                  </span>
                  {currentVersion?.is_current && (
                    <span className="text-xs px-2 py-0.5 bg-green-50 text-green-600 rounded">
                      当前版本
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={contentType}
                    onChange={(e) => setContentType(e.target.value)}
                    className="text-xs px-2 py-1 border border-slate-200 rounded bg-white text-slate-600"
                  >
                    <option value="json">JSON</option>
                    <option value="yaml">YAML</option>
                    <option value="env">.env</option>
                    <option value="properties">Properties</option>
                  </select>
                </div>
              </div>
              <textarea
                value={configContent}
                onChange={(e) => setConfigContent(e.target.value)}
                placeholder={`输入${contentType}格式的配置...`}
                className="w-full h-96 px-4 py-3 font-mono text-sm bg-slate-50 text-slate-800 resize-none focus:outline-none"
                spellCheck={false}
              />
              <div className="flex items-center gap-3 px-4 py-3 border-t border-slate-100 bg-white">
                <input
                  type="text"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="版本备注（可选）"
                  className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors text-sm font-medium"
                >
                  <Save className="w-4 h-4" />
                  {saving ? '保存中...' : '保存新版本'}
                </button>
              </div>
            </div>
          </div>

          {/* Version History */}
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-700">版本历史</span>
                  <span className="text-xs text-slate-400">{versions.length} 个版本</span>
                </div>
              </div>
              <div className="max-h-[500px] overflow-y-auto">
                {versions.map((version) => (
                  <div
                    key={version.id}
                    className={`px-4 py-3 border-b border-slate-50 hover:bg-slate-50 transition-colors ${
                      currentVersion?.id === version.id ? 'bg-indigo-50/50' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <Hash className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-sm font-medium text-slate-900">
                          v{version.version_number}
                        </span>
                        {version.is_current && (
                          <span className="text-[10px] px-1.5 py-0.5 bg-green-100 text-green-700 rounded">
                            当前
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => loadVersion(version)}
                          className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                          title="加载此版本"
                        >
                          <FileText className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            setDiffFrom(version.version_number);
                            setDiffTo(currentVersion?.version_number || 0);
                          }}
                          className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                          title="选择为对比版本"
                        >
                          <GitCompare className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    {version.comment && (
                      <p className="text-xs text-slate-500 mb-1">{version.comment}</p>
                    )}
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <User className="w-3 h-3" />
                      <span>{version.created_by}</span>
                      <Clock className="w-3 h-3 ml-1" />
                      <span>{new Date(version.created_at).toLocaleString('zh-CN')}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Diff Controls */}
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <h3 className="text-sm font-medium text-slate-700 mb-3">版本对比</h3>
              <div className="flex items-center gap-2 mb-3">
                <select
                  value={diffFrom}
                  onChange={(e) => setDiffFrom(Number(e.target.value))}
                  className="flex-1 text-xs px-2 py-1.5 border border-slate-200 rounded bg-white"
                >
                  <option value={0}>选择版本</option>
                  {versions.map((v) => (
                    <option key={v.id} value={v.version_number}>
                      v{v.version_number}
                    </option>
                  ))}
                </select>
                <span className="text-slate-400 text-xs">→</span>
                <select
                  value={diffTo}
                  onChange={(e) => setDiffTo(Number(e.target.value))}
                  className="flex-1 text-xs px-2 py-1.5 border border-slate-200 rounded bg-white"
                >
                  <option value={0}>选择版本</option>
                  {versions.map((v) => (
                    <option key={v.id} value={v.version_number}>
                      v{v.version_number}
                    </option>
                  ))}
                </select>
              </div>
              <button
                onClick={handleDiff}
                disabled={!diffFrom || !diffTo || diffFrom === diffTo}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 disabled:opacity-50 text-sm font-medium transition-colors"
              >
                <GitCompare className="w-4 h-4" />
                对比差异
              </button>
            </div>

            {/* Rollback Controls */}
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <h3 className="text-sm font-medium text-slate-700 mb-3">回滚配置</h3>
              <div className="space-y-3">
                <select
                  value={rollbackVersion}
                  onChange={(e) => setRollbackVersion(Number(e.target.value))}
                  className="w-full text-xs px-2 py-1.5 border border-slate-200 rounded bg-white"
                >
                  <option value={0}>选择要回滚的版本</option>
                  {versions.map((v) => (
                    <option key={v.id} value={v.version_number}>
                      v{v.version_number} {v.is_current ? '(当前)' : ''}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={rollbackComment}
                  onChange={(e) => setRollbackComment(e.target.value)}
                  placeholder="回滚备注（可选）"
                  className="w-full text-xs px-2 py-1.5 border border-slate-200 rounded"
                />
                <button
                  onClick={() => setShowRollback(true)}
                  disabled={!rollbackVersion}
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-amber-50 text-amber-700 rounded-lg hover:bg-amber-100 disabled:opacity-50 text-sm font-medium transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  回滚到选中版本
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Diff Modal */}
      {showDiff && diffResult && (
        <DiffModal
          diffResult={diffResult}
          onClose={() => {
            setShowDiff(false);
            setDiffResult(null);
          }}
        />
      )}

      {/* Rollback Confirm Modal */}
      {showRollback && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4 shadow-xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">确认回滚</h3>
                <p className="text-sm text-slate-500">
                  回滚到版本 v{rollbackVersion} 将创建一个新版本
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowRollback(false)}
                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                取消
              </button>
              <button
                onClick={handleRollback}
                className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 font-medium"
              >
                确认回滚
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DiffModal({
  diffResult,
  onClose,
}: {
  diffResult: { from: ConfigVersion; to: ConfigVersion };
  onClose: () => void;
}) {
  const { from, to } = diffResult;

  // Simple line-by-line diff
  const fromLines = (from.config_content || JSON.stringify(from.config_data, null, 2)).split('\n');
  const toLines = (to.config_content || JSON.stringify(to.config_data, null, 2)).split('\n');

  // Simple LCS-based diff
  const diff: { type: 'equal' | 'add' | 'remove'; line: string }[] = [];
  let i = 0,
    j = 0;

  while (i < fromLines.length || j < toLines.length) {
    if (i < fromLines.length && j < toLines.length && fromLines[i] === toLines[j]) {
      diff.push({ type: 'equal', line: fromLines[i] });
      i++;
      j++;
    } else if (
      i < fromLines.length &&
      (j >= toLines.length || !toLines.slice(j).includes(fromLines[i]))
    ) {
      diff.push({ type: 'remove', line: fromLines[i] });
      i++;
    } else {
      diff.push({ type: 'add', line: toLines[j] });
      j++;
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl w-full max-w-4xl mx-4 shadow-xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h3 className="text-lg font-bold text-slate-900">版本对比</h3>
            <p className="text-sm text-slate-500">
              v{from.version_number} → v{to.version_number}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-auto p-6">
          <div className="font-mono text-sm space-y-0.5">
            {diff.map((d, idx) => (
              <div
                key={idx}
                className={`px-3 py-1 rounded ${
                  d.type === 'add'
                    ? 'bg-green-50 text-green-800'
                    : d.type === 'remove'
                    ? 'bg-red-50 text-red-800'
                    : 'text-slate-700'
                }`}
              >
                <span className="inline-block w-6 text-slate-400 select-none">
                  {d.type === 'add' ? '+' : d.type === 'remove' ? '-' : ' '}
                </span>
                {d.line || ' '}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
