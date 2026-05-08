import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Clock,
  Database,
  Wifi,
  Users,
  MessageSquare,
  TrendingUp,
  RefreshCw,
  Filter
} from 'lucide-react';
import api from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { cn } from '../../utils/cn';

interface ChannelHealth {
  type: string;
  name: string;
  isActive: boolean;
  isConnected: boolean;
  pendingMessageCount: number;
  failedMessageCount: number;
  lastActivityAt: string | null;
  status: 'HEALTHY' | 'WARNING' | 'ERROR';
  issue: string | null;
}

interface SystemIssue {
  id: string;
  severity: 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL';
  component: string;
  title: string;
  description: string;
  occurredAt: string;
  resolvedAt: string | null;
  status: 'ACTIVE' | 'RESOLVED' | 'INVESTIGATING';
  affectedResource: string;
}

interface SystemHealth {
  overallStatus: 'HEALTHY' | 'WARNING' | 'ERROR';
  lastCheckAt: string;
  databaseConnected: boolean;
  databaseStatus: string;
  totalChannels: number;
  activeChannels: number;
  healthyChannels: number;
  channels: ChannelHealth[];
  totalMessages: number;
  pendingMessages: number;
  failedMessages: number;
  messagesLast24Hours: number;
  totalAgents: number;
  onlineAgents: number;
  onCallAgents?: number;
  idleAgents?: number;
  totalConversations: number;
  activeConversations: number;
  waitingConversations: number;
  websocketHealthy: boolean;
  recentIssues: SystemIssue[];
  systemInfo?: Record<string, any>;
}

export default function SystemHealth() {
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [autoRefresh, setAutoRefresh] = useState(true);

  useEffect(() => {
    fetchHealth();
    const intervalId = autoRefresh ? setInterval(fetchHealth, 30000) : null;
    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [autoRefresh]);

  const fetchHealth = async () => {
    try {
      setLoading(true);
      const response = await api.get('/system/health');
      setHealth(response.data.data);
    } catch (error) {
      console.error('Failed to fetch system health', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'HEALTHY':
        return <CheckCircle2 className="w-5 h-5 text-green-500" />;
      case 'WARNING':
        return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
      case 'ERROR':
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'HEALTHY':
        return 'bg-green-50 border-green-200';
      case 'WARNING':
        return 'bg-yellow-50 border-yellow-200';
      case 'ERROR':
        return 'bg-red-50 border-red-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'CRITICAL':
        return 'bg-red-100 text-red-800';
      case 'ERROR':
        return 'bg-orange-100 text-orange-800';
      case 'WARNING':
        return 'bg-yellow-100 text-yellow-800';
      case 'INFO':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading && !health) {
    return (
      <div className="flex items-center justify-center h-screen">
        <LoadingSpinner />
      </div>
    );
  }

  if (!health) {
    return (
      <div className="p-8 text-center text-red-600">
        <AlertCircle className="w-12 h-12 mx-auto mb-2" />
        <p>Unable to load system health data</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
            {getStatusIcon(health.overallStatus)}
            System Health Dashboard
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Last updated: {new Date(health.lastCheckAt).toLocaleTimeString()}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchHealth}
            disabled={loading}
            className="p-2 hover:bg-gray-200 rounded-lg transition-colors"
          >
            <RefreshCw className={cn('w-5 h-5', loading && 'animate-spin')} />
          </button>
          <label className="flex items-center gap-2 px-3 py-2 bg-white rounded-lg border border-gray-300 cursor-pointer hover:bg-gray-50">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded"
            />
            <span className="text-sm text-gray-700">Auto-refresh</span>
          </label>
        </div>
      </div>

      {/* Overall Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Database */}
        <div
          className={cn(
            'p-4 rounded-lg border-2',
            health.databaseConnected
              ? 'bg-green-50 border-green-200'
              : 'bg-red-50 border-red-200'
          )}
        >
          <div className="flex items-center gap-3">
            <Database
              className={health.databaseConnected ? 'text-green-600' : 'text-red-600'}
            />
            <div>
              <p className="text-sm text-gray-600">Database</p>
              <p className="font-semibold text-gray-900">
                {health.databaseConnected ? 'Connected' : 'Disconnected'}
              </p>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="p-4 rounded-lg border-2 bg-blue-50 border-blue-200">
          <div className="flex items-center gap-3">
            <MessageSquare className="text-blue-600" />
            <div>
              <p className="text-sm text-gray-600">Messages</p>
              <p className="font-semibold text-gray-900">
                {health.totalMessages.toLocaleString()}
              </p>
              <p className="text-xs text-gray-600">
                {health.messagesLast24Hours} last 24h
              </p>
            </div>
          </div>
        </div>

        {/* Agents */}
        <div className="p-4 rounded-lg border-2 bg-purple-50 border-purple-200">
          <div className="flex items-center gap-3">
            <Users className="text-purple-600" />
            <div>
              <p className="text-sm text-gray-600">Agents Online</p>
              <p className="font-semibold text-gray-900">
                {health.onlineAgents} / {health.totalAgents}
              </p>
            </div>
          </div>
        </div>

        {/* WebSocket */}
        <div
          className={cn(
            'p-4 rounded-lg border-2',
            health.websocketHealthy
              ? 'bg-green-50 border-green-200'
              : 'bg-red-50 border-red-200'
          )}
        >
          <div className="flex items-center gap-3">
            <Wifi className={health.websocketHealthy ? 'text-green-600' : 'text-red-600'} />
            <div>
              <p className="text-sm text-gray-600">WebSocket</p>
              <p className="font-semibold text-gray-900">
                {health.websocketHealthy ? 'Healthy' : 'Down'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Channels Health */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Channels Status</h2>
          <p className="text-sm text-gray-600 mt-1">
            {health.healthyChannels} of {health.totalChannels} channels healthy
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase">
                  Channel
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase">
                  Connection
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-700 uppercase">
                  Pending
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-700 uppercase">
                  Failed
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase">
                  Last Activity
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {health.channels.map((channel) => (
                <tr key={channel.type} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">
                    {channel.name}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(channel.status)}
                      <span
                        className={cn(
                          'px-2 py-1 rounded text-xs font-medium',
                          channel.status === 'HEALTHY'
                            ? 'bg-green-100 text-green-800'
                            : channel.status === 'WARNING'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-red-100 text-red-800'
                        )}
                      >
                        {channel.status}
                      </span>
                    </div>
                    {channel.issue && (
                      <p className="text-xs text-gray-600 mt-1">{channel.issue}</p>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={cn(
                        'px-2 py-1 rounded text-xs font-medium',
                        channel.isConnected
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-800'
                      )}
                    >
                      {channel.isConnected ? 'Connected' : 'Disconnected'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right text-sm font-medium text-gray-900">
                    {channel.pendingMessageCount}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span
                      className={cn(
                        'px-2 py-1 rounded text-xs font-medium',
                        channel.failedMessageCount > 0
                          ? 'bg-red-100 text-red-800'
                          : 'bg-gray-100 text-gray-800'
                      )}
                    >
                      {channel.failedMessageCount}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {channel.lastActivityAt
                      ? new Date(channel.lastActivityAt).toLocaleTimeString()
                      : 'Never'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Message Queue Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-6 rounded-lg shadow border-l-4 border-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Active Conversations</p>
              <p className="text-3xl font-bold text-gray-900">
                {health.activeConversations}
              </p>
            </div>
            <TrendingUp className="w-10 h-10 text-blue-500 opacity-20" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow border-l-4 border-yellow-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Waiting Conversations</p>
              <p className="text-3xl font-bold text-gray-900">
                {health.waitingConversations}
              </p>
            </div>
            <Clock className="w-10 h-10 text-yellow-500 opacity-20" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow border-l-4 border-red-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Failed Messages</p>
              <p className="text-3xl font-bold text-gray-900">
                {health.failedMessages}
              </p>
            </div>
            <AlertCircle className="w-10 h-10 text-red-500 opacity-20" />
          </div>
        </div>
      </div>

      {/* Recent Issues */}
      {health.recentIssues && health.recentIssues.length > 0 && (
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Recent Issues</h2>
          </div>
          <div className="space-y-4 p-6">
            {health.recentIssues.map((issue) => (
              <div
                key={issue.id}
                className={cn(
                  'p-4 rounded-lg border-l-4',
                  issue.severity === 'CRITICAL'
                    ? 'bg-red-50 border-red-500'
                    : issue.severity === 'ERROR'
                    ? 'bg-orange-50 border-orange-500'
                    : issue.severity === 'WARNING'
                    ? 'bg-yellow-50 border-yellow-500'
                    : 'bg-blue-50 border-blue-500'
                )}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={cn('px-2 py-1 rounded text-xs font-bold', getSeverityColor(issue.severity))}>
                        {issue.severity}
                      </span>
                      <span className="text-xs text-gray-600 bg-white px-2 py-1 rounded">
                        {issue.component}
                      </span>
                    </div>
                    <h3 className="font-semibold text-gray-900 mt-2">{issue.title}</h3>
                    <p className="text-sm text-gray-700 mt-1">{issue.description}</p>
                    {issue.affectedResource && (
                      <p className="text-xs text-gray-600 mt-2">
                        <span className="font-medium">Affected:</span> {issue.affectedResource}
                      </p>
                    )}
                    <p className="text-xs text-gray-600 mt-2">
                      {new Date(issue.occurredAt).toLocaleString()}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'px-3 py-1 rounded text-xs font-medium whitespace-nowrap',
                      issue.status === 'ACTIVE'
                        ? 'bg-red-100 text-red-800'
                        : issue.status === 'INVESTIGATING'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-green-100 text-green-800'
                    )}
                  >
                    {issue.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* System Info */}
      {health.systemInfo && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">System Information</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Object.entries(health.systemInfo).map(([key, value]) => (
              <div key={key} className="bg-gray-50 p-3 rounded">
                <p className="text-xs text-gray-600 uppercase font-medium">{key}</p>
                <p className="text-sm font-semibold text-gray-900 mt-1">{String(value)}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
