import { apiClient } from './apiClient';

export interface DashboardStats {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  totalTasks: number;
  myTasks: number;
  completedTasks: number;
  totalBugs: number;
  openBugs: number;
  myBugs: number;
  totalMembers: number;
  activeMembers: number;
  totalBudget: number;
}

export interface DashboardTask {
  id: string;
  key?: string;
  title: string;
  status: string;
  priority: string;
  projectId: string;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardBug {
  id: string;
  title: string;
  status: string;
  severity: string;
  projectId: string;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardSprint {
  sprint: {
    id: string;
    name: string;
    goal: string;
    projectId: string;
    status: string;
    startDate: string | null;
    endDate: string | null;
  };
  projectName: string;
  totalTasks: number;
  completedTasks: number;
}

export interface DashboardActivity {
  id: string;
  type: string;
  title: string;
  description: string;
  projectName?: string;
  createdAt: string;
}

export interface DashboardProject {
  id: string;
  key: string;
  name: string;
  client: string;
  status: string;
  createdAt: string;
  budget: number;
}

export interface ChartPoint {
  label: string;
  count: number;
}

export interface DashboardCharts {
  tasksByStatus: ChartPoint[];
  bugsBySeverity: ChartPoint[];
  projectsByStatus: ChartPoint[];
  workload: { name: string; count: number }[];
  weeklyCompletion: ChartPoint[];
}

export interface DashboardData {
  greeting: string;
  stats: DashboardStats;
  charts: DashboardCharts;
  myTasks: DashboardTask[];
  myBugs: DashboardBug[];
  activeSprints: DashboardSprint[];
  recentActivity: DashboardActivity[];
  recentProjects: DashboardProject[];
  notifications: { id: string; title: string; message: string; type: string; read: boolean; createdAt: string }[];
}

export const dashboardService = {
  get: async (): Promise<DashboardData> => {
    const { data } = await apiClient.get<DashboardData>('/dashboard');
    return data;
  },
};
