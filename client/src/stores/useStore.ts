import { create } from 'zustand';
import type { Project, Agent, TestRun } from '../types';

interface StoreState {
  // 数据
  projects: Project[];
  currentAgent: Agent | null;
  testRuns: TestRun[];
  
  // 加载状态
  loading: {
    projects: boolean;
    agent: boolean;
    testRuns: boolean;
  };
  
  // 操作
  setProjects: (projects: Project[]) => void;
  setCurrentAgent: (agent: Agent | null) => void;
  setTestRuns: (testRuns: TestRun[]) => void;
  
  updateProject: (project: Project) => void;
  removeProject: (id: number) => void;
  
  setLoading: (key: keyof StoreState['loading'], value: boolean) => void;
}

export const useStore = create<StoreState>((set) => ({
  // 初始数据
  projects: [],
  currentAgent: null,
  testRuns: [],
  
  // 初始加载状态
  loading: {
    projects: false,
    agent: false,
    testRuns: false
  },
  
  // 设置数据
  setProjects: (projects) => set({ projects }),
  setCurrentAgent: (agent) => set({ currentAgent: agent }),
  setTestRuns: (testRuns) => set({ testRuns }),
  
  // 更新单个项目
  updateProject: (project) => set((state) => ({
    projects: state.projects.map(p => p.id === project.id ? project : p)
  })),
  removeProject: (id) => set((state) => ({
    projects: state.projects.filter(p => p.id !== id)
  })),
  
  // 设置加载状态
  setLoading: (key, value) => set((state) => ({
    loading: { ...state.loading, [key]: value }
  }))
}));
