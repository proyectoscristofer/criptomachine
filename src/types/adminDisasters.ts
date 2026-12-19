import type { NaturalDisasterType } from '../types';

export interface AdminNaturalDisasterState {
  type: NaturalDisasterType;
  startedAt: number;
  endsAt: number;
  triggeredBy?: string;
  triggeredAt?: number;
}

export interface AdminNaturalDisasterData {
  active: AdminNaturalDisasterState | null;
  expired?: AdminNaturalDisasterState;
}

export interface AdminTriggerNaturalDisasterResult {
  disaster: AdminNaturalDisasterState;
  farmsUpdated: number;
}

export interface AdminClearNaturalDisasterResult {
  cleared: boolean;
  previous?: AdminNaturalDisasterState;
  farmsUpdated?: number;
}
