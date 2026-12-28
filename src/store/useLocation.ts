import { useCallback, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { useI18n } from '../i18n/I18nContext';
import type { ToastMessage } from '../types';

export type SelectedLocation = { city: string; country: string };

export function useLocationState(
  init: () => SelectedLocation
): [SelectedLocation, Dispatch<SetStateAction<SelectedLocation>>] {
  const [selectedLocation, setSelectedLocationState] = useState<SelectedLocation>(init);
  return [selectedLocation, setSelectedLocationState];
}

export function useLocationActions(
  setSelectedLocationState: Dispatch<SetStateAction<SelectedLocation>>,
  addToast: (type: ToastMessage['type'], message: string) => void,
  t: ReturnType<typeof useI18n>['t']
) {
  const setSelectedLocation = useCallback(
    (loc: { city: string; country: string }) => {
      setSelectedLocationState(loc);
      addToast('info', t('toastLocationUpdated', { city: loc.city }));
    },
    [addToast, t]
  );

  return setSelectedLocation;
}
