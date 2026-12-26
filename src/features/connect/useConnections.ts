import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { siteOrigin } from '../../lib/inviteLink';
import { showToast } from '../../lib/toast';
import { useConfirm } from '../../lib/useConfirm';
import { disconnectAll, fetchConnected } from './connectApi';

const KEY = ['connections'];

export function useConnections() {
  const client = useQueryClient();
  const ask = useConfirm();
  const address = `${siteOrigin()}/mcp`;
  const { data } = useQuery({ queryKey: KEY, queryFn: fetchConnected });
  const disconnect = useMutation({
    mutationFn: disconnectAll,
    onSuccess: () => client.setQueryData(KEY, false),
  });
  return {
    address,
    copy: () => void navigator.clipboard.writeText(address).then(() => showToast('Address copied')),
    isConnected: data === true,
    isBusy: disconnect.isPending,
    disconnect: () =>
      ask({
        header: 'Disconnect Claude?',
        message: 'It loses access to your events right away. The events stay as they are.',
        confirm: 'Disconnect',
        onConfirm: () => disconnect.mutate(),
      }),
  };
}
