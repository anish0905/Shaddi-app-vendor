import React from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../theme/ThemeProvider";
import { getServiceByKey, type VendorServiceKey } from "../config/services";
import {
  isOrderCompleted,
  type VendorBalance,
  type VendorOrder,
  type VendorProfile,
  type VendorRequestItem,
} from "../lib/api";
import { fmtDateTime, fmtInr, initials } from "../lib/format";
import { Badge, Button, Card, EmptyState, NoticeBanner, StatTile } from "../components/ui";
import { RADIUS, SPACING } from "../theme/tokens";

interface DashboardScreenProps {
  activeService: VendorServiceKey;
  profile: VendorProfile | null;
  orders: VendorOrder[];
  requests: VendorRequestItem[];
  balance: VendorBalance | null;
  loading: boolean;
  onRefresh: () => void;
  onNavigateTab: (tab: "orders" | "requests" | "finance" | "profile") => void;
  onOpenApply: () => void;
  onOpenCatalog: () => void;
  onOpenServiceSwitcher: () => void;
}

export function DashboardScreen({
  activeService,
  profile,
  orders,
  requests,
  balance,
  loading,
  onRefresh,
  onNavigateTab,
  onOpenApply,
  onOpenCatalog,
  onOpenServiceSwitcher,
}: DashboardScreenProps) {
  const { colors } = useTheme();
  const svc = getServiceByKey(activeService);

  const isVerified = profile?.verificationStatus === 2;
  const isPending = profile?.verificationStatus === 1;
  const isRejected = profile?.verificationStatus === 3;

  const activeOrders = orders.filter(
    (o) => !isOrderCompleted(activeService, o.orderStatus) && o.orderStatus !== 4 && o.orderStatus !== 5,
  ).length;
  const completedOrders =
    orders.filter((o) => isOrderCompleted(activeService, o.orderStatus)).length ||
    Number(balance?.totalCompletedOrders ?? balance?.totalOrdersCompleted ?? 0);
  const pendingRequests = requests.filter((r) => r.status === 1).length;
  const walletBalance = Number(balance?.currentBalance ?? balance?.availableBalance ?? 0);

  const statusMeta = isVerified
    ? { label: "Verified Partner", tone: "success" as const }
    : isPending
      ? { label: "Under Review", tone: "warning" as const }
      : isRejected
        ? { label: "Action Needed", tone: "danger" as const }
        : { label: "Setup Required", tone: "neutral" as const };

  const quickActions: {
    title: string;
    subtitle: string;
    icon: keyof typeof Ionicons.glyphMap;
    tone: "primary" | "success" | "warning" | "info";
    onPress: () => void;
  }[] = [
    {
      title: "Profile & KYC",
      subtitle: isVerified ? "View verified status" : "Complete onboarding",
      icon: "shield-checkmark-outline",
      tone: isVerified ? "success" : "warning",
      onPress: onOpenApply,
    },
    {
      title: "Menus & Timing",
      subtitle: "Categories & off-dates",
      icon: "pricetags-outline",
      tone: "primary",
      onPress: onOpenCatalog,
    },
    {
      title: "Manage Orders",
      subtitle: `${activeOrders} active jobs`,
      icon: "receipt-outline",
      tone: "info",
      onPress: () => onNavigateTab("orders"),
    },
    {
      title: "Requests & Quotes",
      subtitle: `${pendingRequests} waiting reply`,
      icon: "mail-unread-outline",
      tone: "warning",
      onPress: () => onNavigateTab("requests"),
    },
    {
      title: "Wallet & Payouts",
      subtitle: fmtInr(walletBalance),
      icon: "wallet-outline",
      tone: "success",
      onPress: () => onNavigateTab("finance"),
    },
    {
      title: "Switch Service",
      subtitle: svc.short,
      icon: "swap-horizontal-outline",
      tone: "primary",
      onPress: onOpenServiceSwitcher,
    },
  ];

  const tonePalette = {
    primary: { bg: colors.primarySoft, fg: colors.primary },
    success: { bg: colors.successSoft, fg: colors.success },
    warning: { bg: colors.warningSoft, fg: colors.warning },
    info: { bg: colors.infoSoft, fg: colors.info },
  };

  const recentOrders = orders.slice(0, 4);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={styles.scroll}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={onRefresh} tintColor={colors.primary} />
      }
    >
      {/* Hero Partner Card */}
      <View style={[styles.hero, { backgroundColor: colors.primary }]}>
        <View style={styles.heroGlow} />
        <View style={styles.heroTop}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials(profile?.name || svc.label)}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroGreeting}>Welcome back</Text>
            <Text style={styles.heroName} numberOfLines={1}>
              {profile?.name || `${svc.label} Partner`}
            </Text>
            <Text style={styles.heroMeta} numberOfLines={1}>
              {svc.label}
              {profile?.city ? ` · ${profile.city}` : ""}
            </Text>
          </View>
          <Badge label={statusMeta.label} tone={statusMeta.tone} />
        </View>

        <View style={styles.heroDivider} />

        <View style={styles.heroFooter}>
          <View>
            <Text style={styles.heroBalLabel}>Available Wallet Balance</Text>
            <Text style={styles.heroBalValue}>{fmtInr(walletBalance)}</Text>
          </View>
          <Pressable
            onPress={() => onNavigateTab("finance")}
            style={({ pressed }) => [styles.withdrawBtn, { opacity: pressed ? 0.85 : 1 }]}
          >
            <Text style={[styles.withdrawBtnText, { color: colors.primary }]}>View Wallet</Text>
            <Ionicons name="chevron-forward" size={14} color={colors.primary} />
          </Pressable>
        </View>
      </View>

      {/* Onboarding / KYC Status Banner */}
      {!profile ? (
        <Card accentColor={colors.primary} style={styles.ctaCard}>
          <View style={styles.ctaRow}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.ctaTitle, { color: colors.text }]}>
                Activate your {svc.short} profile
              </Text>
              <Text style={[styles.ctaSub, { color: colors.textMuted }]}>
                Submit business details and KYC documents to start receiving customer bookings.
              </Text>
            </View>
          </View>
          <Button
            label="Start Application"
            icon="arrow-forward"
            onPress={onOpenApply}
            style={{ marginTop: 12 }}
          />
        </Card>
      ) : isPending ? (
        <NoticeBanner
          type="warn"
          text="Your partner verification is under admin review. Tap Profile & KYC to inspect your submitted details."
        />
      ) : isRejected ? (
        <Card accentColor={colors.danger} style={styles.ctaCard}>
          <Text style={[styles.ctaTitle, { color: colors.danger }]}>Verification Rejected</Text>
          <Text style={[styles.ctaSub, { color: colors.textMuted, marginTop: 4 }]}>
            {profile.rejectionReason || "Please review your documents and resubmit your profile."}
          </Text>
          <Button
            label="Update & Resubmit"
            variant="danger"
            icon="create-outline"
            onPress={onOpenApply}
            style={{ marginTop: 12 }}
          />
        </Card>
      ) : null}

      {/* KPI Grid */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Today&apos;s Snapshot</Text>
        <View style={styles.kpiGrid}>
          <StatTile
            label="Active Orders"
            value={String(activeOrders)}
            icon="time-outline"
            tone="info"
          />
          <StatTile
            label="Pending Quotes"
            value={String(pendingRequests)}
            icon="chatbubbles-outline"
            tone="warning"
          />
          <StatTile
            label="Completed Jobs"
            value={String(completedOrders)}
            icon="checkmark-done-outline"
            tone="success"
          />
          <StatTile
            label="Wallet Balance"
            value={fmtInr(walletBalance)}
            icon="wallet-outline"
            tone="primary"
          />
        </View>
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Quick Actions</Text>
        <View style={styles.actionGrid}>
          {quickActions.map((act) => {
            const p = tonePalette[act.tone];
            return (
              <Pressable
                key={act.title}
                onPress={act.onPress}
                style={({ pressed }) => [
                  styles.actionCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    opacity: pressed ? 0.8 : 1,
                    transform: [{ scale: pressed ? 0.985 : 1 }],
                  },
                ]}
              >
                <View style={[styles.actionIcon, { backgroundColor: p.bg }]}>
                  <Ionicons name={act.icon} size={20} color={p.fg} />
                </View>
                <Text style={[styles.actionTitle, { color: colors.text }]} numberOfLines={1}>
                  {act.title}
                </Text>
                <Text style={[styles.actionSub, { color: colors.textMuted }]} numberOfLines={1}>
                  {act.subtitle}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Recent Orders */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Orders</Text>
          {orders.length > 0 ? (
            <Pressable onPress={() => onNavigateTab("orders")}>
              <Text style={[styles.seeAll, { color: colors.primary }]}>See all</Text>
            </Pressable>
          ) : null}
        </View>

        {recentOrders.length === 0 ? (
          <EmptyState
            icon="receipt-outline"
            title="No bookings yet"
            subtitle={
              isVerified
                ? "New customer bookings for this service will appear here automatically."
                : "Complete verification to start receiving wedding orders."
            }
            actionLabel={profile ? "Open Orders" : "Complete KYC"}
            onAction={profile ? () => onNavigateTab("orders") : onOpenApply}
          />
        ) : (
          <View style={{ gap: 10 }}>
            {recentOrders.map((order) => {
              const completed = isOrderCompleted(activeService, order.orderStatus);
              const cancelled = order.orderStatus === 4 || order.orderStatus === 5;
              const badge = completed
                ? { label: "Completed", tone: "success" as const }
                : cancelled
                  ? { label: "Cancelled", tone: "danger" as const }
                  : order.orderStatus === 2
                    ? { label: "Confirmed", tone: "info" as const }
                    : { label: "Pending", tone: "warning" as const };

              return (
                <Pressable key={order.id} onPress={() => onNavigateTab("orders")}>
                  <Card style={styles.orderRow}>
                    <View style={styles.orderTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.orderNum, { color: colors.text }]} numberOfLines={1}>
                          {order.orderNumber}
                        </Text>
                        <Text style={[styles.orderSub, { color: colors.textMuted }]} numberOfLines={1}>
                          {order.title || order.purpose || `${svc.short} Booking`}
                        </Text>
                      </View>
                      <Badge label={badge.label} tone={badge.tone} />
                    </View>
                    <View style={[styles.orderBottom, { borderTopColor: colors.border }]}>
                      <Text style={[styles.orderDate, { color: colors.textSubtle }]}>
                        {fmtDateTime(order.bookingDateTime || order.createdAt)}
                      </Text>
                      <Text style={[styles.orderAmt, { color: colors.text }]}>
                        {fmtInr(order.totalAmount)}
                      </Text>
                    </View>
                  </Card>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    padding: SPACING.lg,
    gap: SPACING.lg,
    paddingBottom: 28,
  },
  hero: {
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    overflow: "hidden",
    position: "relative",
    gap: 14,
  },
  heroGlow: {
    position: "absolute",
    right: -40,
    top: -40,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
  },
  heroGreeting: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 11.5,
    fontWeight: "600",
  },
  heroName: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  heroMeta: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 12,
    marginTop: 1,
  },
  heroDivider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  heroFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  heroBalLabel: {
    color: "rgba(255,255,255,0.78)",
    fontSize: 11.5,
    fontWeight: "600",
  },
  heroBalValue: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.4,
    marginTop: 2,
  },
  withdrawBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.full,
  },
  withdrawBtnText: {
    fontSize: 12.5,
    fontWeight: "800",
  },
  ctaCard: {
    padding: SPACING.lg,
  },
  ctaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  ctaTitle: {
    fontSize: 15.5,
    fontWeight: "800",
  },
  ctaSub: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  section: {
    gap: 10,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  seeAll: {
    fontSize: 13,
    fontWeight: "700",
  },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  actionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  actionCard: {
    width: "48%",
    flexGrow: 1,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
  actionIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  actionTitle: {
    fontSize: 13.5,
    fontWeight: "700",
  },
  actionSub: {
    fontSize: 11.5,
  },
  orderRow: {
    padding: 14,
    gap: 10,
  },
  orderTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  orderNum: {
    fontSize: 14,
    fontWeight: "800",
  },
  orderSub: {
    fontSize: 12,
    marginTop: 2,
  },
  orderBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    paddingTop: 9,
  },
  orderDate: {
    fontSize: 11.5,
    fontWeight: "500",
  },
  orderAmt: {
    fontSize: 15,
    fontWeight: "800",
  },
});
