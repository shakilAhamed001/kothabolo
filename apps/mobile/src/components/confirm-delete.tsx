import { Alert, Platform } from 'react-native';

import { useAction } from '@/lib/use-load';
import { Button } from './button';
import { Problem } from './state';

type Props = { title: string; about: string; onConfirm: () => Promise<void> };

/** Something that cannot be undone. The phone asks once more before it happens. */
export function ConfirmDelete({ title, about, onConfirm }: Props) {
  const { busy, error, run } = useAction();
  const confirm = () => run(onConfirm);
  const ask = () => {
    if (Platform.OS === 'web') return void confirm(); // Only used while developing in a browser.
    Alert.alert(title, about, [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void confirm() },
    ]);
  };
  return (
    <>
      {error !== '' && <Problem>{error}</Problem>}
      <Button look="danger" label={busy ? 'Deleting…' : title} disabled={busy} onPress={ask} />
    </>
  );
}
