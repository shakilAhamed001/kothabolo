import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { TutorAvatar } from '@/components/tutor-avatar';
import { Body, Title } from '@/components/typography';

export default function ProgressScreen() {
  return (
    <Screen>
      <View style={styles.empty}>
        <TutorAvatar size={120} />
        <Title style={styles.center}>Nothing to show yet</Title>
        <Body style={styles.center}>
          After your first conversation, this page will show your speaking time, your streak and the
          mistakes you are fixing. Every number will come from your own practice.
        </Body>
        <Button label="Choose a topic" onPress={() => router.navigate('/topics')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  center: { textAlign: 'center' },
});
