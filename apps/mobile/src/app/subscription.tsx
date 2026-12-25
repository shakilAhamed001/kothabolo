import { View } from 'react-native';

import { Meter } from '@/components/meter';
import { Notice } from '@/components/notice';
import { Screen } from '@/components/screen';
import { Loaded } from '@/components/state';
import { Body, Heading, Label, Title } from '@/components/typography';
import { card } from '@/constants/theme';
import { inMinutes, longDate, plans, usageAmount, usageNames } from '@/lib/practice';
import { api } from '@/lib/session';
import { useLoad } from '@/lib/use-load';

export default function SubscriptionScreen() {
  const result = useLoad(api.subscription);
  return (
    <Screen edges={['bottom']}>
      <Title>Your plan</Title>
      <Loaded result={result}>
        {({ plan, current_period_end, today }) => (
          <>
            <View style={card}>
              <Heading>{plans.find(({ id }) => id === plan)?.name}</Heading>
              {current_period_end && plan !== 'free' && <Body>Until {longDate(current_period_end)}</Body>}
              {today.map(({ kind, used, limit }) => (
                <View key={kind} style={{ gap: 6 }}>
                  <Label>{usageNames[kind]}</Label>
                  <Body>
                    {usageAmount(kind, used)} of {usageAmount(kind, limit)} today
                  </Body>
                  <Meter label={usageNames[kind]} value={used} max={limit} />
                </View>
              ))}
              <Body>Everything starts again at midnight, Bangladesh time.</Body>
            </View>
            <Notice>Pro and Premium are not for sale yet. There is nothing to pay today.</Notice>
            <Heading>What you can use each day</Heading>
            {plans.map(({ id, name, voice_seconds, messages, checks }) => (
              <View key={id} style={card}>
                <Label>{name}</Label>
                <Body>
                  {messages} messages, {checks} checks, and {inMinutes(voice_seconds)} of live voice on the
                  website
                </Body>
              </View>
            ))}
          </>
        )}
      </Loaded>
    </Screen>
  );
}
