import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient as createSupabase, type SupabaseClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import { createContext, use, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { ApiError, createClient, messageOf, type Me } from './client';
import { isLocal, readAddress } from './server-address';

const SAVED_ADDRESS = 'kothabolo.server';

/**
 * An app made for one server has EXPO_PUBLIC_API_URL. Otherwise the student types the address once. While developing, the phone already knows your PC's address because Expo sent the app from there, so the backend is on the same PC.
 */
function findFixedAddress(): string | null {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (configured) return configured;
  const pc = Constants.expoConfig?.hostUri?.split(':')[0];
  if (pc) return `http://${pc}:8000`;
  return __DEV__ ? 'http://localhost:8000' : null;
}

const fixedAddress = findFixedAddress();
/** True for the APK that works with any KothaBolo server. */
export const addressCanChange = fixedAddress === null;

let address = fixedAddress;
export const serverAddress = () => address ?? '';

/** Supabase handles passwords and logins. Everything else goes through our own backend. */
let auth: SupabaseClient['auth'] | null = null;

export const api = createClient({
  url: serverAddress,
  token: async () => (await auth?.getSession())?.data.session?.access_token ?? null,
  onLoggedOut: () => void auth?.signOut({ scope: 'local' }),
});

async function connect() {
  if (auth) return auth;
  address ??= await AsyncStorage.getItem(SAVED_ADDRESS);
  if (!address) return null;
  const { supabase_url: url, supabase_publishable_key: key } = await api.config();
  auth ??= createSupabase(url, key, {
    auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  }).auth;
  return auth;
}

/** Checks that KothaBolo answers at this address, then remembers it. */
async function connectTo(typed: string) {
  const candidate = readAddress(typed);
  const server = createClient({ url: () => candidate, token: async () => null, onLoggedOut: () => {} });
  try {
    await server.config();
  } catch (error) {
    if (error instanceof ApiError && !['offline', 'too_slow', 'request_failed'].includes(error.code)) throw error;
    throw new ApiError(
      'no_server',
      isLocal(candidate)
        ? `KothaBolo did not answer at ${candidate}. Is "npm run phone" running on the PC, and is this phone on the same Wi-Fi?`
        : `KothaBolo did not answer at ${candidate}. Check the spelling and your internet connection.`
    );
  }
  await AsyncStorage.setItem(SAVED_ADDRESS, candidate);
  void auth?.stopAutoRefresh();
  auth = null;
  address = candidate;
}

// Android stops timers in the background, so refresh the login only while the app is open.
AppState.addEventListener('change', (state) => {
  if (state === 'active') void auth?.startAutoRefresh();
  else void auth?.stopAutoRefresh();
});

export type Session =
  | { status: 'loading' }
  | { status: 'problem'; message: string }
  | { status: 'choose_server' }
  | { status: 'out' }
  | { status: 'in'; me: Me };

type Value = {
  session: Session;
  auth: SupabaseClient['auth'] | null;
  setMe: (me: Me) => void;
  retry: () => void;
  /** Opens the screen that asks for the server's address. */
  chooseServer: () => void;
  moveTo: (typed: string) => Promise<void>;
  /** True right after registration, so the app asks the first questions. */
  isNew: boolean;
  setIsNew: (isNew: boolean) => void;
};

const SessionContext = createContext<Value | null>(null);

export function useSession() {
  const value = use(SessionContext);
  if (!value) throw new Error('useSession needs SessionProvider');
  return value;
}

/** For the screens behind the login. The root layout makes sure that there is a student. */
export function useMe(): [Me, (me: Me) => void] {
  const { session, setMe } = useSession();
  // While the app is logging out, these screens are still drawn for a moment.
  const [last, setLast] = useState(session.status === 'in' ? session.me : null);
  if (session.status === 'in' && session.me !== last) setLast(session.me);
  const me = session.status === 'in' ? session.me : last;
  if (!me) throw new Error('useMe needs a logged-in student');
  return [me, setMe];
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session>({ status: 'loading' });
  const [connection, setConnection] = useState<SupabaseClient['auth'] | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [isNew, setIsNew] = useState(false);

  useEffect(() => {
    let current = true;
    let unsubscribe = () => {};
    let user: string | null = null;

    const fail = (error: unknown) => {
      if (current) setSession({ status: 'problem', message: messageOf(error) });
    };

    async function open(id: string) {
      if (user === id) return; // Supabase also reports refreshed tokens. Nothing changed then.
      user = id;
      try {
        const me = await api.me();
        if (current && user === id) setSession({ status: 'in', me });
      } catch (error) {
        if (user !== id) return;
        user = null;
        fail(error);
      }
    }

    connect()
      .then((supabaseAuth) => {
        if (!current) return;
        if (!supabaseAuth) return setSession({ status: 'choose_server' });
        setConnection(supabaseAuth);
        const { data } = supabaseAuth.onAuthStateChange((_, login) => {
          if (login) {
            // Supabase asks not to call it again from inside this function, so wait a moment.
            setTimeout(() => void open(login.user.id), 0);
          } else {
            user = null;
            setSession({ status: 'out' });
          }
        });
        unsubscribe = () => data.subscription.unsubscribe();
      })
      .catch(fail);

    return () => {
      current = false;
      unsubscribe();
    };
  }, [attempt]);

  const retry = () => {
    setSession({ status: 'loading' });
    setAttempt((number) => number + 1);
  };
  const chooseServer = () => setSession({ status: 'choose_server' });
  const moveTo = async (typed: string) => {
    await connectTo(typed);
    retry();
  };
  const setMe = (me: Me) => setSession({ status: 'in', me });

  return (
    <SessionContext
      value={{ session, auth: connection, setMe, retry, chooseServer, moveTo, isNew, setIsNew }}>
      {children}
    </SessionContext>
  );
}
