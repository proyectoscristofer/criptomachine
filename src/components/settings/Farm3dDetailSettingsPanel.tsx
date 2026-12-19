import React from 'react';
import { useTranslation } from 'react-i18next';
import { FARM_3D_DETAIL_LEVELS, type Farm3dDetailLevel } from '../../config/farmScene3dDetail';
import { useFarm3dDetail } from '../../hooks/useFarm3dDetail';
import { HudSegmentButton } from '../Button';

function DetailSegmentGroup({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  value: Farm3dDetailLevel;
  onChange: (level: Farm3dDetailLevel) => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="mcm-perf-toggle rounded-xl border border-white/10 bg-black/35 p-2">
      <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-0.5 font-mono">{label}</p>
      <p className="text-[9px] text-slate-600 mb-1.5 leading-snug">{hint}</p>
      <div className="mcm-hud-segment">
        {FARM_3D_DETAIL_LEVELS.map((level) => (
          <HudSegmentButton
            key={level}
            active={value === level}
            onClick={() => onChange(level)}
            title={t(`settings.graphics.farm3dDetail.levels.${level}.hint`)}
          >
            <span className="block text-xs font-semibold">
              {t(`settings.graphics.farm3dDetail.levels.${level}.label`)}
            </span>
            <span className="block text-[9px] text-slate-500 mt-0.5 leading-tight normal-case">
              {t(`settings.graphics.farm3dDetail.levels.${level}.hint`)}
            </span>
          </HudSegmentButton>
        ))}
      </div>
    </div>
  );
}

export const Farm3dDetailSettingsPanel: React.FC = () => {
  const { t } = useTranslation();
  const { baseDetail, machineDetail, setBaseDetail, setMachineDetail } = useFarm3dDetail();

  return (
    <div className="space-y-3">
      <p className="text-[10px] uppercase tracking-wider text-slate-500 font-mono">
        {t('settings.graphics.farm3dDetail.title')}
      </p>
      <DetailSegmentGroup
        label={t('settings.graphics.farm3dDetail.baseLabel')}
        hint={t('settings.graphics.farm3dDetail.baseHint')}
        value={baseDetail}
        onChange={setBaseDetail}
      />
      <DetailSegmentGroup
        label={t('settings.graphics.farm3dDetail.machinesLabel')}
        hint={t('settings.graphics.farm3dDetail.machinesHint')}
        value={machineDetail}
        onChange={setMachineDetail}
      />
      <p className="text-[10px] text-slate-600 leading-snug">{t('settings.graphics.farm3dDetail.applyHint')}</p>
    </div>
  );
};
