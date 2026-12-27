import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useEffectEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { askPermission, readPermission, startPush } from './pushApi';

const PUSH_KEY = ['push'];

/** Whether replies reach this device as notifications, and a way to ask for them. */
export function usePushPermission() {
  const client = useQueryClient();
  const { data = 'none' } = useQuery({ queryKey: PUSH_KEY, queryFn: readPermission });
  const ask = useMutation({
    mutationFn: askPermission,
    onSuccess: (permission) => client.setQueryData(PUSH_KEY, permission),
  });
  return { permission: data, ask: () => ask.mutate() };
}

/** Runs for as long as a host is signed in. Tapping a notification opens the feed, freshly loaded. */
export function usePushDelivery(): void {
  const client = useQueryClient();
  const navigate = useNavigate();
  const open = useEffectEvent(() => {
    void client.invalidateQueries({ queryKey: ['events'] });
    void navigate('/activity');
  });
  useEffect(() => startPush(() => open()), []);
}
