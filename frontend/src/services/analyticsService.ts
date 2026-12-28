import type { AnalyticsOverview } from '../types';
import { apiRequest } from './client';

export const analyticsService = {
  async getOverview(): Promise<AnalyticsOverview> {
    return apiRequest<AnalyticsOverview>('/analytics/overview');
  },
};
