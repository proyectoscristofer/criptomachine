import { useCallback, useSyncExternalStore } from 'react';
import {
  getFarm3dBaseDetail,
  getFarm3dMachineDetail,
  setFarm3dBaseDetail,
  setFarm3dMachineDetail,
  subscribeFarm3dDetail,
  type Farm3dDetailLevel,
} from '../config/farmScene3dDetail';

const DEFAULT_LEVEL: Farm3dDetailLevel = 'medium';

export function useFarm3dDetail() {
  const baseDetail = useSyncExternalStore(
    subscribeFarm3dDetail,
    getFarm3dBaseDetail,
    () => DEFAULT_LEVEL
  );
  const machineDetail = useSyncExternalStore(
    subscribeFarm3dDetail,
    getFarm3dMachineDetail,
    () => DEFAULT_LEVEL
  );

  const setBaseDetail = useCallback((level: Farm3dDetailLevel) => {
    setFarm3dBaseDetail(level);
  }, []);

  const setMachineDetail = useCallback((level: Farm3dDetailLevel) => {
    setFarm3dMachineDetail(level);
  }, []);

  return {
    baseDetail,
    machineDetail,
    setBaseDetail,
    setMachineDetail,
  };
}
