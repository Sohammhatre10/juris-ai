import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';
import { colors } from '../theme/tokens';
import { useAppStore } from '../store/useAppStore';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { ClientStackParamList, LawyerStackParamList } from './types';
import { HomeScreen } from '../screens/client/HomeScreen';
import { RecordScreen } from '../screens/client/RecordScreen';
import { ReviewScreen } from '../screens/client/ReviewScreen';
import { ConfirmScreen } from '../screens/client/ConfirmScreen';
import { MissingScreen } from '../screens/client/MissingScreen';
import { MatchingScreen } from '../screens/client/MatchingScreen';
import { MatchedScreen } from '../screens/client/MatchedScreen';
import { TrackerScreen } from '../screens/client/TrackerScreen';
import { RequestsScreen } from '../screens/lawyer/RequestsScreen';
import { CasesScreen } from '../screens/lawyer/CasesScreen';
import { CaseDetailScreen } from '../screens/lawyer/CaseDetailScreen';
import { ProfileScreen } from '../screens/lawyer/ProfileScreen';

const Root = createNativeStackNavigator();
const Client = createNativeStackNavigator<ClientStackParamList>();
const Cases = createNativeStackNavigator<LawyerStackParamList>();
const Tabs = createBottomTabNavigator();

const navTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: colors.bg, card: colors.bg, text: colors.text, border: colors.divider, primary: colors.text },
};

function ClientStack() {
  return (
    <Client.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Client.Screen name="Home" component={HomeScreen} />
      <Client.Screen name="Record" component={RecordScreen} />
      <Client.Screen name="Review" component={ReviewScreen} />
      <Client.Screen name="Confirm" component={ConfirmScreen} />
      <Client.Screen name="Missing" component={MissingScreen} />
      <Client.Screen name="Matching" component={MatchingScreen} />
      <Client.Screen name="Matched" component={MatchedScreen} />
      <Client.Screen name="Tracker" component={TrackerScreen} />
    </Client.Navigator>
  );
}

function CasesStack() {
  return (
    <Cases.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Cases.Screen name="Cases" component={CasesScreen} />
      <Cases.Screen name="Detail" component={CaseDetailScreen} />
    </Cases.Navigator>
  );
}

function LawyerTabs() {
  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.secondary,
        tabBarStyle: { backgroundColor: colors.bg, borderTopColor: colors.divider, minHeight: 64, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 13 },
        tabBarIcon: ({ color, size }) => {
          const name = route.name === 'Requests' ? 'radio-outline' : route.name === 'CaseStack' ? 'folder-outline' : 'person-outline';
          return <Ionicons name={name} size={size} color={color} />;
        },
      })}
    >
      <Tabs.Screen name="Requests" component={RequestsScreen} />
      <Tabs.Screen name="CaseStack" component={CasesStack} options={{ title: 'Cases' }} />
      <Tabs.Screen name="Profile" component={ProfileScreen} />
    </Tabs.Navigator>
  );
}

export function RootNavigator() {
  const hydrated = useAppStore((state) => state.hydrated);
  const role = useAppStore((state) => state.session?.role);
  if (!hydrated) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  return (
    <NavigationContainer theme={navTheme}>
      <Root.Navigator key={role ?? 'signed-out'} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        {role === 'lawyer' ? (
          <Root.Screen name="Lawyer" component={LawyerTabs} />
        ) : role === 'client' ? (
          <Root.Screen name="Client" component={ClientStack} />
        ) : (
          <Root.Screen name="Login" component={LoginScreen} />
        )}
      </Root.Navigator>
    </NavigationContainer>
  );
}
