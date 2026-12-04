'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { formatDate, getStatusBadge, getPriorityBadge, departments, categories } from '@/lib/utils';



interface Complaint {
  _id: string;
  trackingId: string;
  citizenName?: string;
  name?: string;
  email: string;
  phone?: string;
  department: string;
  category: string;
  description: string;
  address?: string;
  location?: string;
  latitude?: number;
  longitude?: number;
  complaintType?: string;
  image?: string;
  audio?: string;
  transcription?: string;
  status: string;
  priority?: string;
  priorityLevel?: string;
  priorityScore?: number;
  sentiment?: string;
  expectedSla?: string;
  keywords?: string[];
  dateFiled?: string;
  createdAt?: string;
  adminReply?: string;
  updatedAt: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

interface DistributionItem {
  _id: string;
  count: number;
}

export default function AdminDashboardPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [summary, setSummary] = useState({
    total: 0,
    highPriority: 0,
    resolved: 0,
  });
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 10, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    status: '',
    department: '',
    category: '',
    priorityLevel: '',
  });
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [updateData, setUpdateData] = useState({
    status: '',
    adminReply: '',
  });
  const [updating, setUpdating] = useState(false);
  const [actionError, setActionError] = useState('');
  const [departmentDistribution, setDepartmentDistribution] = useState<DistributionItem[]>([]);
  const [priorityDistribution, setPriorityDistribution] = useState<DistributionItem[]>([]);
  const [statusDistribution, setStatusDistribution] = useState<DistributionItem[]>([]);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    fetchComplaints();
  }, [filters, pagination.page]);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const response = await fetch('/api/analytics?period=3650');
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Unable to load analytics.');
        const analytics = data.analytics;
        setDepartmentDistribution(analytics.departmentDistribution || []);
        setPriorityDistribution(analytics.priorityDistribution || []);
        setStatusDistribution(
          Object.entries(analytics.statusDistribution || {}).map(([status, count]) => ({
            _id: status.replace(/([A-Z])/g, ' $1').replace(/^./, (value) => value.toUpperCase()),
            count: Number(count),
          }))
        );
      } catch (error) {
        console.error('Error fetching dashboard analytics:', error);
        setActionError(error instanceof Error ? error.message : 'Unable to load analytics.');
      }
    };
    void fetchAnalytics();
  }, []);

  const fetchComplaints = async () => {
    try {
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
        ...filters,
      });

      const response = await fetch(`/api/complaints?${params}`);
      const data = await response.json();

      if (response.ok) {
        setComplaints(data.complaints);
        setPagination(data.pagination);
        setSummary(data.summary);
      } else {
        setActionError(data.error || 'Unable to load complaints.');
      }
    } catch (error) {
      console.error('Error fetching complaints:', error);
      setActionError('Network error while loading complaints.');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleUpdateComplaint = async () => {
    if (!selectedComplaint) return;

    setUpdating(true);
    setActionError('');
    try {
      const response = await fetch(`/api/complaints/${selectedComplaint._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      if (response.ok) {
        setShowModal(false);
        setSelectedComplaint(null);
        setUpdateData({ status: '', adminReply: '' });
        await fetchComplaints();
      } else {
        const data = await response.json();
        setActionError(data.error || 'Unable to update complaint.');
      }
    } catch (error) {
      console.error('Error updating complaint:', error);
      setActionError('Network error while updating complaint.');
    } finally {
      setUpdating(false);
    }
  };

  const openUpdateModal = (complaint: Complaint) => {
    setActionError('');
    setSelectedComplaint(complaint);
    setUpdateData({
      status: complaint.status,
      adminReply: complaint.adminReply || '',
    });
    setShowModal(true);
  };

  const handleLogout = async () => {
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' });
      if (!response.ok) {
        setActionError('Unable to end the admin session. Please try again.');
        return;
      }
      window.location.href = '/admin';
    } catch (error) {
      console.error('Error logging out:', error);
      setActionError('Network error while logging out.');
    }
  };

  const handleExportCSV = async () => {
    setExporting(true);
    setActionError('');
    try {
      const params = new URLSearchParams({ page: '1', limit: '100', ...filters });
      const firstResponse = await fetch(`/api/complaints?${params}`);
      const firstPage = await firstResponse.json();
      if (!firstResponse.ok) throw new Error(firstPage.error || 'Unable to export complaints.');
      const pages = Number(firstPage.pagination?.pages || 1);
      const remainingPages = await Promise.all(
        Array.from({ length: Math.max(0, pages - 1) }, (_, index) => {
          const pageParams = new URLSearchParams({ page: String(index + 2), limit: '100', ...filters });
          return fetch(`/api/complaints?${pageParams}`).then(async (response) => {
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || 'Unable to export complaints.');
            return data.complaints as Complaint[];
          });
        })
      );
      const rows = [...(firstPage.complaints as Complaint[]), ...remainingPages.flat()];
      const columns: Array<[string, (complaint: Complaint) => unknown]> = [
        ['Tracking ID', (item) => item.trackingId],
        ['Citizen', (item) => item.citizenName || item.name],
        ['Email', (item) => item.email],
        ['Department', (item) => item.department],
        ['Category', (item) => item.category],
        ['Priority', (item) => item.priorityLevel || item.priority],
        ['Priority Score', (item) => item.priorityScore],
        ['Status', (item) => item.status],
        ['Expected SLA', (item) => item.expectedSla],
        ['Admin Reply', (item) => item.adminReply],
        ['Created At', (item) => item.createdAt || item.dateFiled],
      ];
      const csvCell = (value: unknown) => {
        const cell = String(value ?? '');
        const safeCell = /^[=+\-@\t\r]/.test(cell) ? `'${cell}` : cell;
        return `"${safeCell.replace(/"/g, '""')}"`;
      };
      const csv = [
        columns.map(([label]) => csvCell(label)).join(','),
        ...rows.map((item) => columns.map(([, value]) => csvCell(value(item))).join(',')),
      ].join('\r\n');
      const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'grievancego-complaints.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (error) {
      console.error('Error exporting complaints:', error);
      setActionError(error instanceof Error ? error.message : 'Unable to export complaints.');
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-primary-600">
                Admin Dashboard
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-600">Welcome, Admin</span>
              <button
                type="button"
                onClick={handleLogout}
                className="text-primary-600 hover:text-primary-700 font-medium"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <motion.div
          className="mb-8 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3"
          initial="hidden"
          animate="visible"
          variants={{ visible: { transition: { staggerChildren: 0.1 } } }}
        >
          <motion.div variants={{ hidden: { opacity: 0, y: 18 }, visible: { opacity: 1, y: 0 } }} whileHover={{ y: -4 }} className="card text-center">
            <h3 className="text-lg font-semibold text-gray-900">Total Complaints</h3>
            <p className="text-3xl font-bold text-primary-600">{summary.total}</p>
          </motion.div>
          <motion.div variants={{ hidden: { opacity: 0, y: 18 }, visible: { opacity: 1, y: 0 } }} whileHover={{ y: -4 }} className="card text-center">
            <h3 className="text-lg font-semibold text-gray-900">High / Critical Priority</h3>
            <p className="text-3xl font-bold text-danger-600">
              {summary.highPriority}
            </p>
          </motion.div>
          <motion.div variants={{ hidden: { opacity: 0, y: 18 }, visible: { opacity: 1, y: 0 } }} whileHover={{ y: -4 }} className="card text-center">
            <h3 className="text-lg font-semibold text-gray-900">Resolved</h3>
            <p className="text-3xl font-bold text-success-600">
              {summary.resolved}
            </p>
          </motion.div>
        </motion.div>

        <motion.section
          className="mb-8 grid gap-6 lg:grid-cols-3"
          aria-label="Complaint analytics"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.45 }}
        >
          <DistributionChart title="Complaints by Department" items={departmentDistribution} color="bg-blue-600" />
          <DistributionChart title="Priority Breakdown" items={priorityDistribution} color="bg-amber-500" />
          <DistributionChart title="Status Breakdown" items={statusDistribution} color="bg-emerald-600" />
        </motion.section>

        {/* Filters */}
        <div className="card mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Filters</h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
              <select
                value={filters.status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                className="form-select"
              >
                <option value="">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Priority</label>
              <select
                value={filters.priorityLevel}
                onChange={(e) => handleFilterChange('priorityLevel', e.target.value)}
                className="form-select"
              >
                <option value="">All Priorities</option>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Department</label>
              <select
                value={filters.department}
                onChange={(e) => handleFilterChange('department', e.target.value)}
                className="form-select"
              >
                <option value="">All Departments</option>
                {departments.map((dept) => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
              <select
                value={filters.category}
                onChange={(e) => handleFilterChange('category', e.target.value)}
                className="form-select"
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Complaints Table */}
        {actionError && (
          <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {actionError}
          </div>
        )}
        <div className="card">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-semibold text-gray-900">Complaints</h3>
            <button type="button" onClick={handleExportCSV} disabled={exporting} className="rounded-lg border border-primary-600 px-4 py-2 text-sm font-medium text-primary-700 hover:bg-primary-50 disabled:opacity-50 dark:text-primary-300 dark:hover:bg-gray-800">
              {exporting ? 'Preparing CSV…' : 'Export CSV'}
            </button>
          </div>
          
          {complaints.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-600">No complaints found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Tracking ID
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Complainant
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Department
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Category
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Description
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Priority
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date Filed
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {complaints.map((complaint) => (
                    <tr key={complaint._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="font-mono text-sm text-primary-600">
                          {complaint.trackingId}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">{complaint.citizenName || complaint.name}</div>
                          <div className="text-sm text-gray-500">{complaint.email}</div>
                          {complaint.phone && <div className="text-sm text-gray-500">{complaint.phone}</div>}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {complaint.department}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {complaint.category}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        <span
                          className="block max-w-xs truncate"
                          title={complaint.description || 'No description provided'}
                        >
                          {complaint.description || 'No description provided'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 capitalize">
                        {(complaint.complaintType || 'text').replace('-', ' ')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded border text-xs font-medium ${getPriorityBadge(complaint.priorityLevel || complaint.priority || 'Medium')}`}>
                          {complaint.priorityLevel || complaint.priority || 'Medium'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusBadge(complaint.status)}`}>
                          {complaint.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatDate(new Date(complaint.createdAt || complaint.dateFiled || complaint.updatedAt))}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          type="button"
                          onClick={() => openUpdateModal(complaint)}
                          className="text-primary-600 hover:text-primary-900"
                        >
                          Update
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="flex items-center justify-between mt-6">
              <div className="text-sm text-gray-700">
                Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} results
              </div>
              <div className="flex space-x-2">
                <button
                  type="button"
                  onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                  disabled={pagination.page === 1}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                  disabled={pagination.page === pagination.pages}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Update Modal */}
      {showModal && selectedComplaint && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <motion.div initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="relative top-10 mx-auto my-8 max-w-2xl p-6 border shadow-lg rounded-2xl bg-white dark:border-gray-700 dark:bg-gray-900">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Update Complaint: {selectedComplaint.trackingId}
              </h3>
              
              <section className="mb-5">
                <h4 className="mb-2 text-xs font-bold tracking-wider text-gray-500">CITIZEN INFORMATION</h4>
                <div className="bg-gray-50 p-3 rounded text-sm border">
                <p><strong>Name:</strong> {selectedComplaint.citizenName || selectedComplaint.name}</p>
                <p><strong>Email:</strong> {selectedComplaint.email}</p>
                {selectedComplaint.phone && <p><strong>Phone:</strong> {selectedComplaint.phone}</p>}
                </div>
              </section>
              <section className="mb-5">
                <h4 className="mb-2 text-xs font-bold tracking-wider text-gray-500">COMPLAINT INFORMATION</h4>
                <div className="bg-gray-50 p-3 rounded text-sm border">
                  <p><strong>Type:</strong> {(selectedComplaint.complaintType || 'text').replace('-', ' ')}</p>
                  <p><strong>Department:</strong> {selectedComplaint.department}</p>
                  <p><strong>Category:</strong> {selectedComplaint.category}</p>
                  {selectedComplaint.priorityScore !== undefined && <p><strong>AI priority score:</strong> {selectedComplaint.priorityScore}/100 ({selectedComplaint.sentiment})</p>}
                  {selectedComplaint.keywords?.length ? <p><strong>AI keywords:</strong> {selectedComplaint.keywords.join(', ')}</p> : null}
                  <p className="mt-2 text-gray-700"><strong>Issue:</strong> {selectedComplaint.description}</p>
                  {selectedComplaint.transcription && <p className="mt-2 text-gray-700"><strong>Voice transcription:</strong> {selectedComplaint.transcription}</p>}
                  {selectedComplaint.image && <a href={selectedComplaint.image} target="_blank" rel="noreferrer" className="mt-2 inline-block text-primary-600 hover:underline">View attached photo</a>}
                  {selectedComplaint.audio && <audio controls src={selectedComplaint.audio} className="mt-3 w-full">Your browser does not support audio playback.</audio>}
                </div>
              </section>
              <section className="mb-5">
                <h4 className="mb-2 text-xs font-bold tracking-wider text-gray-500">LOCATION INFORMATION</h4>
                <div className="bg-gray-50 p-3 rounded text-sm border">
                  <p><strong>Issue address:</strong> {selectedComplaint.address || selectedComplaint.location || 'Not provided'}</p>
                  <p className="mt-1"><strong>Coordinates:</strong> {selectedComplaint.latitude !== undefined && selectedComplaint.longitude !== undefined ? `${selectedComplaint.latitude}, ${selectedComplaint.longitude}` : 'Not provided'}</p>
                  {selectedComplaint.latitude !== undefined && selectedComplaint.longitude !== undefined && <a href={`https://www.google.com/maps?q=${selectedComplaint.latitude},${selectedComplaint.longitude}`} target="_blank" rel="noreferrer" className="mt-3 inline-block rounded bg-primary-600 px-3 py-2 text-sm font-medium text-white hover:bg-primary-700">View on Map</a>}
                </div>
              </section>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                  <select
                    value={updateData.status}
                    onChange={(e) => setUpdateData(prev => ({ ...prev, status: e.target.value }))}
                    className="form-select"
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Admin Reply</label>
                  <textarea
                    value={updateData.adminReply}
                    onChange={(e) => setUpdateData(prev => ({ ...prev, adminReply: e.target.value }))}
                    rows={4}
                    className="form-input"
                    placeholder="Enter official reply..."
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleUpdateComplaint}
                  disabled={updating}
                  className="btn-primary disabled:opacity-50"
                >
                  {updating ? 'Updating...' : 'Update'}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}

function DistributionChart({
  title,
  items,
  color,
}: {
  title: string;
  items: DistributionItem[];
  color: string;
}) {
  const maximum = Math.max(1, ...items.map((item) => item.count));

  return (
    <motion.div className="card" whileHover={{ y: -3 }} transition={{ duration: 0.2 }}>
      <h2 className="mb-5 text-base font-semibold text-gray-900">{title}</h2>
      {items.length === 0 ? (
        <p className="text-sm text-gray-500">No data available yet.</p>
      ) : (
        <ul className="space-y-4">
          {items.map((item) => (
            <li key={item._id} className="grid grid-cols-[minmax(5rem,8rem)_1fr_auto] items-center gap-3 text-sm">
              <span className="truncate text-gray-600" title={item._id}>{item._id}</span>
              <span className="h-2.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700">
                <span className={`block h-full rounded-full ${color}`} style={{ width: `${(item.count / maximum) * 100}%` }} />
              </span>
              <span className="min-w-5 text-right font-semibold text-gray-900">{item.count}</span>
            </li>
          ))}
        </ul>
      )}
    </motion.div>
  );
}
