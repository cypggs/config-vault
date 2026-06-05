'use client';

import { useState, useEffect, useCallback } from 'react';
import { AuditLog } from '@/types';
import {
  Filter,
  Clock,
  User,
  ArrowUpDown,
  Plus,
  Pencil,
  Trash2,
  RotateCcw,
  Server,
  Layers,
  FileText,
} from 'lucide-react';

const actionIcons: Record<string, React.ReactNode> = {
  CREATE: <Plus className="w-4 h-4" />,
  UPDATE: <Pencil className="w-4 h-4" />,
  DELETE: <Trash2 className="w-4 h-4" />,
  ROLLBACK: <RotateCcw className="w-4 h-4" />,
};

const actionColors: Record<string, string> = {
  CREATE: 'bg-green-50 text-green-700 border-green-200',
  UPDATE: 'bg-blue-50 text-blue-700 border-blue-200',
  DELETE: 'bg-red-50 text-red-700 border-red-200',
  ROLLBACK: 'bg-amber-50 text-amber-700 border-amber-200',
};

const targetIcons: Record<string, React.ReactNode> = {
  app: <Server className="w-3.5 h-3.5" />,
  env: <Layers className="w-3.5 h-3.5" />,
  config: <FileText className="w-3.5 h-3.5" />,
};

export default function AuditPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({
    action: '',
    targetType: '',
  });
  const [offset, setOffset] = useState(0);
  const [total, setTotal] = useState(0);
  const limit = 50;

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('limit', String(limit));
      params.set('offset', String(offset));
      if (filter.action) params.set('action', filter.action);
      if (filter.targetType) params.set('targetType', filter.targetType);

      const res = await fetch(`/api/audit-logs?${params}`);
      const data = await res.json();
      setLogs(data.data || []);
      setTotal(data.count || 0);
    } catch (err) {
      console.error('Failed to fetch audit logs:', err);
    } finally {
      setLoading(false);
    }
  }, [filter, offset]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const totalPages = Math.ceil(total / limit);
  const currentPage = Math.floor(offset / limit) + 1;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">审计日志</h1>
          <p className="text-slate-500 mt-1">所有配置变更的完整审计记录</p>
        </div>
        <div className="text-sm text-slate-500">
          共 {total} 条记录
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-6">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-sm text-slate-500">筛选:</span>
        </div>
        <select
          value={filter.action}
          onChange={(e) => {
            setFilter((f) => ({ ...f, action: e.target.value }));
            setOffset(0);
          }}
          className="text-sm px-3 py-1.5 border border-slate-200 rounded-lg bg-white"
        >
          <option value="">所有操作</option>
          <option value="CREATE">创建</option>
          <option value="UPDATE">更新</option>
          <option value="DELETE">删除</option>
          <option value="ROLLBACK">回滚</option>
        </select>
        <select
          value={filter.targetType}
          onChange={(e) => {
            setFilter((f) => ({ ...f, targetType: e.target.value }));
            setOffset(0);
          }}
          className="text-sm px-3 py-1.5 border border-slate-200 rounded-lg bg-white"
        >
          <option value="">所有类型</option>
          <option value="app">应用</option>
          <option value="env">环境</option>
          <option value="config">配置</option>
        </select>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-20">
            <Clock className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-900">暂无审计记录</h3>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/50">
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">
                      操作
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">
                      类型
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">
                      目标
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">
                      版本
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">
                      备注
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">
                      操作人
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">
                      时间
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr
                      key={log.id}
                      className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium border ${
                            actionColors[log.action] || 'bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                        >
                          {actionIcons[log.action]}
                          {log.action === 'CREATE'
                            ? '创建'
                            : log.action === 'UPDATE'
                            ? '更新'
                            : log.action === 'DELETE'
                            ? '删除'
                            : log.action === 'ROLLBACK'
                            ? '回滚'
                            : log.action}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                          {targetIcons[log.target_type]}
                          {log.target_type === 'app'
                            ? '应用'
                            : log.target_type === 'env'
                            ? '环境'
                            : log.target_type === 'config'
                            ? '配置'
                            : log.target_type}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm text-slate-700 font-mono text-xs">
                          {log.target_id
                            ? log.target_id.slice(0, 8) + '...'
                            : '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {log.version_from !== null || log.version_to !== null ? (
                          <span className="text-xs font-mono text-slate-600">
                            {log.version_from !== null ? `v${log.version_from}` : '-'} →{' '}
                            {log.version_to !== null ? `v${log.version_to}` : '-'}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm text-slate-600 line-clamp-1">
                          {log.comment || '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 text-sm text-slate-600">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          {log.changed_by}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                          <Clock className="w-3.5 h-3.5" />
                          {new Date(log.changed_at).toLocaleString('zh-CN')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
                <div className="text-sm text-slate-500">
                  第 {currentPage} / {totalPages} 页
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setOffset((o) => Math.max(0, o - limit))}
                    disabled={offset === 0}
                    className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    上一页
                  </button>
                  <button
                    onClick={() =>
                      setOffset((o) => (o + limit < total ? o + limit : o))
                    }
                    disabled={offset + limit >= total}
                    className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    下一页
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
