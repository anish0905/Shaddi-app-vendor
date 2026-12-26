import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Platform, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ThemeProvider, useTheme } from "./src/theme/ThemeProvider";
import { AuthProvider, useAuth } from "./src/lib/auth";
import { getServiceByKey, type VendorServiceKey } from "./src/config/services";
import {
  fetchVendorFinance,
  fetchVendorOrders,
  fetchVendorProfile,
  fetchVendorRequests,
  isOrderCompleted,
  type VendorAccount,
  type VendorBalance,
  type VendorLedger,
  type VendorOrder,
  type VendorPayout,
  type VendorProfile,
  type VendorRequestItem,
} from "./src/lib/api";
import { AppHeader } from "./src/components/AppHeader";
import { BottomTabBar, type MainTabKey } from "./src/components/BottomTabBar";
import { ServiceSwitcherModal } from "./src/components/ServiceSwitcherModal";
import { LoginScreen } from "./src/screens/LoginScreen";
import { DashboardScreen } from "./src/screens/DashboardScreen";
import { OrdersScreen } from "./src/screens/OrdersScreen";
import { RequestsScreen } from "./src/screens/RequestsScreen";
import { FinanceScreen } from "./src/screens/FinanceScreen";
import { ApplyProfileScreen } from "./src/screens/ApplyProfileScreen";
import { ManageCatalogScreen } from "./src/screens/ManageCatalogScreen";
import { ProfileScreen } from "./src/screens/ProfileScreen";

type SubRoute = null | "apply" | "catalog";

function AppShell() {
  const { colors, isDark } = useTheme();
  const { session, activeService, setActiveService, bootstrapping } = useAuth();

  const [tab, setTab] = useState<MainTabKey>("home");
  const [subRoute, setSubRoute] = useState<SubRoute>(null);
  const [switcherOpen, setSwitcherOpen] = useState(false);

  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState<VendorProfile | null>(null);
  const [orders, setOrders] = useState<VendorOrder[]>([]);
  const [requests, setRequests] = useState<VendorRequestItem[]>([]);
  const [balance, setBalance] = useState<VendorBalance | null>(null);
  const [account, setAccount] = useState<VendorAccount | null>(null);
  const [payouts, setPayouts] = useState<VendorPayout[]>([]);
  const [ledgers, setLedgers] = useState<VendorLedger[]>([]);

  const loadData = useCallback(async () => {
    if (!session?.userId) return;
    setLoading(true);
    try {
      const p = await fetchVendorProfile(activeService, session.userId);
      setProfile(p);
      if (!p?.id) {
        setOrders([]);
        setRequests([]);
        setBalance(null);
        setAccount(null);
        setPayouts([]);
        setLedgers([]);
        return;
      }
      const [ords, reqs, fin] = await Promise.all([
        fetchVendorOrders(activeService, p.id),
        fetchVendorRequests(activeService, p.id),
        fetchVendorFinance(activeService, p.id),
      ]);
      setOrders(ords);
      setRequests(reqs);
      setBalance(fin.balance);
      setAccount(fin.account);
      setPayouts(fin.payouts);
      setLedgers(fin.ledgers);
    } finally {
      setLoading(false);
    }
  }, [session?.userId, activeService]);

  useEffect(() => {
    const userId = session?.userId;
    if (!userId) return;
    let cancelled = false;
    (async () => {
      try {
        const p = await fetchVendorProfile(activeService, userId);
        if (cancelled) return;
        setProfile(p);
        if (!p?.id) {
          setOrders([]);
          setRequests([]);
          setBalance(null);
          setAccount(null);
          setPayouts([]);
          setLedgers([]);
          return;
        }
        const [ords, reqs, fin] = await Promise.all([
          fetchVendorOrders(activeService, p.id),
          fetchVendorRequests(activeService, p.id),
          fetchVendorFinance(activeService, p.id),
        ]);
        if (cancelled) return;
        setOrders(ords);
        setRequests(reqs);
        setBalance(fin.balance);
        setAccount(fin.account);
        setPayouts(fin.payouts);
        setLedgers(fin.ledgers);
      } catch {
        // Handled per-request
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session?.userId, activeService]);

  async function handleSwitchService(key: VendorServiceKey) {
    await setActiveService(key);
    setSubRoute(null);
  }

  if (bootstrapping) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bg }]}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.bootText, { color: colors.textMuted }]}>Loading Become Vendor…</Text>
      </View>
    );
  }

  if (!session) {
    return (
      <>
        <StatusBar style={isDark ? "light" : "dark"} />
        <LoginScreen />
      </>
    );
  }

  const svc = getServiceByKey(activeService);
  const pendingRequests = requests.filter((r) => r.status === 1).length;
  const activeOrders = orders.filter(
    (o) => !isOrderCompleted(activeService, o.orderStatus) && o.orderStatus !== 4 && o.orderStatus !== 5,
  ).length;

  const headerMeta = (() => {
    if (subRoute === "apply") {
      return { title: "Profile & KYC", subtitle: `${svc.label} onboarding` };
    }
    if (subRoute === "catalog") {
      return { title: "Menus & Timing", subtitle: `${svc.label} availability` };
    }
    switch (tab) {
      case "orders":
        return { title: "Orders", subtitle: `${activeOrders} active bookings` };
      case "requests":
        return { title: "Requests & Quotes", subtitle: `${pendingRequests} waiting reply` };
      case "finance":
        return { title: "Wallet & Payouts", subtitle: `${svc.short} earnings` };
      case "profile":
        return { title: "Profile & Settings", subtitle: svc.label };
      default:
        return { title: "Become Vendor", subtitle: `${svc.label} Command Center` };
    }
  })();

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <AppHeader
        title={headerMeta.title}
        subtitle={headerMeta.subtitle}
        activeService={activeService}
        showBack={subRoute !== null}
        onBack={() => setSubRoute(null)}
        onOpenServiceSwitcher={() => setSwitcherOpen(true)}
      />

      <View style={{ flex: 1 }}>
        {subRoute === "apply" ? (
          <ApplyProfileScreen
            key={`apply-${activeService}-${profile?.id ?? "new"}-${profile?.verificationStatus ?? 0}`}
            userId={session.userId}
            activeService={activeService}
            profile={profile}
            onSaved={loadData}
            onOpenCatalog={() => setSubRoute("catalog")}
            onOpenOrders={() => {
              setSubRoute(null);
              setTab("orders");
            }}
          />
        ) : subRoute === "catalog" ? (
          <ManageCatalogScreen
            key={`catalog-${activeService}-${profile?.id ?? "new"}`}
            activeService={activeService}
            profile={profile}
          />
        ) : tab === "home" ? (
          <DashboardScreen
            activeService={activeService}
            profile={profile}
            orders={orders}
            requests={requests}
            balance={balance}
            loading={loading}
            onRefresh={loadData}
            onNavigateTab={(t) => setTab(t)}
            onOpenApply={() => setSubRoute("apply")}
            onOpenCatalog={() => setSubRoute("catalog")}
            onOpenServiceSwitcher={() => setSwitcherOpen(true)}
          />
        ) : tab === "orders" ? (
          <OrdersScreen
            key={`orders-${activeService}`}
            activeService={activeService}
            profile={profile}
            orders={orders}
            loading={loading}
            onRefresh={loadData}
          />
        ) : tab === "requests" ? (
          <RequestsScreen
            key={`requests-${activeService}`}
            activeService={activeService}
            profile={profile}
            requests={requests}
            loading={loading}
            onRefresh={loadData}
          />
        ) : tab === "finance" ? (
          <FinanceScreen
            key={`finance-${activeService}-${account?.id ?? "noacc"}`}
            activeService={activeService}
            profile={profile}
            balance={balance}
            account={account}
            payouts={payouts}
            ledgers={ledgers}
            loading={loading}
            onRefresh={loadData}
          />
        ) : (
          <ProfileScreen
            activeService={activeService}
            profile={profile}
            onOpenApply={() => setSubRoute("apply")}
            onOpenCatalog={() => setSubRoute("catalog")}
            onSelectService={handleSwitchService}
          />
        )}
      </View>

      {subRoute === null ? (
        <BottomTabBar
          activeTab={tab}
          onSelect={(t) => setTab(t)}
          pendingRequests={pendingRequests}
          activeOrders={activeOrders}
        />
      ) : null}

      <ServiceSwitcherModal
        visible={switcherOpen}
        activeService={activeService}
        onSelect={handleSwitchService}
        onClose={() => setSwitcherOpen(false)}
      />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <WebMobileFrame>
            <AppShell />
          </WebMobileFrame>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function WebMobileFrame({ children }: { children: React.ReactNode }) {
  const { colors, isDark } = useTheme();
  if (Platform.OS !== "web") return <>{children}</>;

  return (
    <View
      style={[
        styles.webBackdrop,
        { backgroundColor: isDark ? "#050811" : "#E2E8F0" },
      ]}
    >
      <View
        style={[
          styles.webPhone,
          {
            backgroundColor: colors.bg,
            borderColor: isDark ? "#1E293B" : "#CBD5E1",
          },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  webBackdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    paddingHorizontal: 12,
  },
  webPhone: {
    width: "100%",
    maxWidth: 430,
    height: "100%",
    maxHeight: 900,
    borderRadius: 28,
    borderWidth: 1,
    overflow: "hidden",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.22,
    shadowRadius: 36,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  bootText: {
    fontSize: 13.5,
    fontWeight: "600",
  },
});
