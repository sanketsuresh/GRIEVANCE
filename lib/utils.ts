import { IComplaint } from '@/models/Complaint';
import { randomInt } from 'crypto';

export function generateTrackingId(): string {
  const year = new Date().getFullYear();
  const sequence = randomInt(0, 10_000).toString().padStart(4, '0');
  return `GRV-${year}-${sequence}`;
}

export function formatDate(date: Date): string {
  return new Date(date).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getStatusColor(status: string): string {
  switch (status) {
    case 'Pending':
      return 'bg-yellow-500 text-white';
    case 'In Progress':
      return 'bg-blue-500 text-white';
    case 'Resolved':
      return 'bg-green-500 text-white';
    default:
      return 'bg-gray-500 text-white';
  }
}

export function getStatusBadge(status: string): string {
  switch (status) {
    case 'Pending':
      return 'bg-yellow-50 text-yellow-700 border-yellow-200';
    case 'In Progress':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'Resolved':
      return 'bg-green-50 text-green-700 border-green-200';
    default:
      return 'bg-gray-50 text-gray-700 border-gray-200';
  }
}

export function getPriorityBadge(priority: string): string {
  switch (priority) {
    case 'Critical':
      return 'bg-red-700 text-white border-red-800 font-bold shadow-sm';
    case 'High':
      return 'bg-orange-600 text-white border-orange-700 font-semibold shadow-sm';
    case 'Medium':
      return 'bg-yellow-500 text-white border-yellow-600 font-medium shadow-sm';
    case 'Low':
      return 'bg-green-600 text-white border-green-700 shadow-sm';
    default:
      return 'bg-gray-500 text-white border-gray-600 shadow-sm';
  }
}

export const departments = [
  'Water Supply',
  'Electricity',
  'Roads & Public Works',
  'Sanitation',
  'Public Safety',
  'Healthcare',
  'Transport',
  'General Civic Services',
];

export const categories = [
  'Infrastructure',
  'Service Delivery',
  'Corruption',
  'Delay in Services',
  'Quality Issues',
  'Billing Problems',
  'Other'
];
