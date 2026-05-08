import { useEffect, useState } from 'react';
import { Calendar, Users, X } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../../components/common/Modal';
import { authApi } from '../../services/api';
import { formatRelativeTime } from '../../utils/format';

export interface ManagerAssignment {
  id: string;
  agentOrMarketerId: string;
  managerId: string;
  managerName: string;
  managerEmail: string;
  assignedFrom: string;
  assignedTo: string | null;
  reason?: string;
  isActive: boolean;
}

interface ManagerHistoryModalProps {
  open: boolean;
  onClose: () => void;
  userId: string;
  userName: string;
  userType: 'agent' | 'marketer';
}

export default function ManagerHistoryModal({
  open,
  onClose,
  userId,
  userName,
  userType,
}: ManagerHistoryModalProps) {
  const [history, setHistory] = useState<ManagerAssignment[]>([]);
  const [currentAssignment, setCurrentAssignment] = useState<ManagerAssignment | null>(null);
  const [loading, setLoading] = useState(false);
  const [showAssignForm, setShowAssignForm] = useState(false);
  const [selectedManagerId, setSelectedManagerId] = useState('');
  const [reason, setReason] = useState('');
  const [managers, setManagers] = useState<Array<{ id: string; fullName: string; email: string }>>([]);

  useEffect(() => {
    if (!open) return;
    loadData();
  }, [open, userId]);

  const loadData = async () => {
    setLoading(true);
    try {
      // Load manager history
      const historyEndpoint = userType === 'agent'
        ? authApi.getAgentManagerHistory(userId)
        : authApi.getMarketerManagerHistory(userId);
      
      const historyResponse = await historyEndpoint;
      setHistory(historyResponse.data?.data || []);

      // Load current assignment
      const currentEndpoint = userType === 'agent'
        ? authApi.getAgentCurrentManager(userId)
        : authApi.getMarketerCurrentManager(userId);
      
      const currentResponse = await currentEndpoint;
      if (currentResponse.data?.data) {
        setCurrentAssignment(currentResponse.data.data);
      }

      // Load available managers filtered by role
      const managerRole = userType === 'agent' ? 'AGENT_MANAGER' : 'MARKETING_MANAGER';
      const usersResponse = await authApi.getUsers(0, 500, managerRole);
      const allUsers = usersResponse.data?.data?.content || [];
      const filteredManagers = allUsers.filter((u: any) => u.status === 'ACTIVE');
      setManagers(filteredManagers);
    } catch (error) {
      toast.error('Failed to load manager history');
    } finally {
      setLoading(false);
    }
  };

  const handleAssignManager = async () => {
    if (!selectedManagerId) {
      toast.error('Please select a manager');
      return;
    }

    try {
      const assignEndpoint = userType === 'agent'
        ? authApi.assignAgentManager(userId, selectedManagerId, reason)
        : authApi.assignMarketerManager(userId, selectedManagerId, reason);
      
      await assignEndpoint;
      toast.success('Manager assigned successfully');
      setShowAssignForm(false);
      setSelectedManagerId('');
      setReason('');
      loadData();
    } catch (error) {
      toast.error('Failed to assign manager');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`Manager History - ${userName}`} size="lg">
      <div className="space-y-6">
        {/* Current Assignment */}
        {currentAssignment && (
          <div className="rounded-lg border border-green-200 bg-green-50 p-4">
            <div className="mb-2 flex items-center gap-2 text-green-700">
              <Users className="w-4 h-4" />
              <span className="font-semibold">Current Manager</span>
            </div>
            <div className="space-y-1 text-sm">
              <p className="font-medium text-gray-800">{currentAssignment.managerName}</p>
              <p className="text-gray-600">{currentAssignment.managerEmail}</p>
              <p className="text-green-600">
                Assigned from {new Date(currentAssignment.assignedFrom).toLocaleDateString()}
              </p>
              {currentAssignment.reason && (
                <p className="text-gray-500">Reason: {currentAssignment.reason}</p>
              )}
            </div>
          </div>
        )}

        {/* Assign New Manager */}
        <div>
          {!showAssignForm ? (
            <button
              onClick={() => setShowAssignForm(true)}
              className="rounded-lg border border-blue-300 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100 transition-colors"
            >
              + Assign New Manager
            </button>
          ) : (
            <div className="space-y-3 rounded-lg border border-blue-200 bg-blue-50 p-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Select Manager
                </label>
                <select
                  value={selectedManagerId}
                  onChange={(e) => setSelectedManagerId(e.target.value)}
                  className="input-field w-full"
                >
                  <option value="">Choose a manager...</option>
                  {managers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName} ({m.email})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Reason (optional)
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g., Project change, Performance improvement"
                  className="input-field w-full"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleAssignManager}
                  className="rounded-lg bg-blue-600 text-white px-4 py-2 text-sm font-medium hover:bg-blue-700 transition-colors"
                >
                  Confirm Assignment
                </button>
                <button
                  onClick={() => {
                    setShowAssignForm(false);
                    setSelectedManagerId('');
                    setReason('');
                  }}
                  className="rounded-lg border border-gray-300 bg-white text-gray-700 px-4 py-2 text-sm font-medium hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* History Timeline */}
        <div>
          <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            Assignment History
          </h3>
          
          {loading ? (
            <div className="text-center py-4 text-gray-500">Loading...</div>
          ) : history.length === 0 ? (
            <div className="text-center py-4 text-gray-500 text-sm">
              No manager assignments yet
            </div>
          ) : (
            <div className="space-y-3">
              {history.map((assignment, idx) => (
                <div
                  key={assignment.id}
                  className="relative rounded-lg border border-gray-200 p-4 pb-4"
                >
                  {/* Timeline dot */}
                  {idx === 0 && (
                    <div className="absolute left-6 top-0 h-2 w-2 bg-blue-500 rounded-full -translate-x-5 translate-y-4" />
                  )}

                  <div className="space-y-2">
                    <div className="font-medium text-gray-800">{assignment.managerName}</div>
                    <div className="text-sm text-gray-600">{assignment.managerEmail}</div>

                    <div className="flex items-center gap-4 text-xs text-gray-500 flex-wrap">
                      <span>
                        From: {new Date(assignment.assignedFrom).toLocaleDateString()}
                      </span>
                      {assignment.assignedTo && (
                        <span>
                          To: {new Date(assignment.assignedTo).toLocaleDateString()}
                        </span>
                      )}
                      {!assignment.assignedTo && (
                        <span className="text-green-600 font-medium">Current</span>
                      )}
                    </div>

                    {assignment.reason && (
                      <div className="text-sm text-gray-600">
                        <span className="font-medium">Reason:</span> {assignment.reason}
                      </div>
                    )}

                    {assignment.assignedTo && (
                      <div className="text-xs text-gray-500">
                        Duration:{' '}
                        {Math.ceil(
                          (new Date(assignment.assignedTo).getTime() -
                            new Date(assignment.assignedFrom).getTime()) /
                            (1000 * 60 * 60 * 24)
                        )}{' '}
                        days
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
