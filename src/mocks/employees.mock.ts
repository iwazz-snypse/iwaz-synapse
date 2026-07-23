import type { Employee } from '../types/workSummary';

export const employees: Employee[] = [
  { id: 'EMP-SAMPLE-001', name: '김가상', departmentId: 'DEPT-DEV', departmentName: '가상 제품개발팀', position: '선임' },
  { id: 'EMP-SAMPLE-002', name: '이가상', departmentId: 'DEPT-INFRA', departmentName: '가상 인프라팀', position: '책임' },
  { id: 'EMP-SAMPLE-003', name: '박가상', departmentId: 'DEPT-PLAN', departmentName: '가상 서비스기획팀', position: '매니저' }
];
