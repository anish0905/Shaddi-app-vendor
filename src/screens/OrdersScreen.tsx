import React, { useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../theme/ThemeProvider";
import type { VendorServiceKey } from "../config/services";
import {
  cancelVendorOrder,
  endVendorService,
  isOrderCompleted,
  markVendorOutForDelivery,
  recordVendorCashPayment,
  startVendorService,
  verifyVendorOrder,
  type VendorOrder,
  type VendorProfile,
} from "../lib/api";
import { fmtDateTime, fmtInr } from "../lib/format";
import { Badge, Button, Card, EmptyState, Input, NoticeBanner } from "../components/ui";
import { RADIUS, SPACING } from "../theme/tokens";

type FilterKey = "all" | "pending" | "confirmed" | "completed" | "cancelled";

export function OrdersScreen({
  activeService,
  profile,
  orders,
  loading,
  onRefresh,
}: {
  activeService: VendorServiceKey;
  profile: VendorProfile | null;
  orders: VendorOrder[];
  loading: boolean;
  onRefresh: () => void;
}) {
  const { colors } = useTheme();
  const [filter, setFilter] = useState<FilterKey>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [cashInputs, setCashInputs] = useState<Record<string, string>>({});
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const [cancelConfirmId, setCancelConfirmId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      const done = isOrderCompleted(activeService, o.orderStatus);
      const cancelled = o.orderStatus === 4 || o.orderStatus === 5;
      if (filter === "completed") return done;
      if (filter === "cancelled") return cancelled;
      if (filter === "confirmed") return o.orderStatus === 2 && !done;
      if (filter === "pending") return o.orderStatus === 1;
      return true;
    });
  }, [orders, filter, activeService]);

  async function runAction(orderId: string, successText: string, fn: () => Promise<void>) {
    setBusyId(orderId);
    setNotice(null);
    try {
      await fn();
      setNotice({ type: "ok", text: successText });
      onRefresh();
    } catch (e) {
      setNotice({ type: "err", text: e instanceof Error ? e.message : "Action failed. Try again." });
    } finally {
      setBusyId(null);
    }
  }

  const tabs: { key: FilterKey; label: string }[] = [
    { key: "all", label: `All (${orders.length})` },
    { key: "pending", label: "Pending" },
    { key: "confirmed", label: "Confirmed" },
    { key: "completed", label: "Completed" },
    { key: "cancelled", label: "Cancelled" },
  ];

  const serviceStatusLabel = (s: number) => {
    if (s === 1) return "On the Way";
    if (s === 2) return "In Progress";
    if (s === 3) return "Service Done";
    return "Not Started";
  };

  if (!profile) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.bg }}
        contentContainerStyle={styles.scroll}
      >
        <EmptyState
          icon="shield-outline"
          title="Complete your partner profile first"
          subtitle="Once your profile is created and verified, customer bookings will appear here."
        />
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={styles.scroll}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={onRefresh} tintColor={colors.primary} />
      }
    >
      {/* Filter Chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
        {tabs.map((t) => {
          const active = filter === t.key;
          return (
            <Pressable
              key={t.key}
              onPress={() => setFilter(t.key)}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={[styles.filterText, { color: active ? "#FFFFFF" : colors.textMuted }]}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {notice ? (
        <NoticeBanner type={notice.type} text={notice.text} onDismiss={() => setNotice(null)} />
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState
          icon="receipt-outline"
          title="No orders in this filter"
          subtitle="Pull down to refresh or switch to another booking status tab."
        />
      ) : (
        <View style={{ gap: 12 }}>
          {filtered.map((order) => {
            const done = isOrderCompleted(activeService, order.orderStatus);
            const cancelled = order.orderStatus === 4 || order.orderStatus === 5;
            const total = Number(order.totalAmount ?? 0);
            const paid = Number(order.payment?.amountPaid ?? 0);
            const due = Math.max(0, Number(order.payment?.amountDue ?? total - paid));
            const isBusy = busyId === order.id;

            const orderBadge = done
              ? { label: "Completed", tone: "success" as const }
              : cancelled
                ? { label: "Cancelled", tone: "danger" as const }
                : order.orderStatus === 2
                  ? { label: "Confirmed", tone: "info" as const }
                  : { label: "Pending", tone: "warning" as const };

            const address = [
              order.addressDetails?.flatOrHouse,
              order.addressDetails?.streetOrArea,
              order.addressDetails?.city,
              order.addressDetails?.pinCode,
            ]
              .filter(Boolean)
              .join(", ");

            return (
              <Card key={order.id} style={styles.card}>
                <View style={styles.head}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.orderNum, { color: colors.text }]}>{order.orderNumber}</Text>
                    <Text style={[styles.orderTitle, { color: colors.textMuted }]} numberOfLines={2}>
                      {order.title || order.purpose || "Wedding Booking"}
                    </Text>
                  </View>
                  <Badge label={orderBadge.label} tone={orderBadge.tone} />
                </View>

                <View style={styles.metaList}>
                  <View style={styles.metaItem}>
                    <Ionicons name="calendar-outline" size={14} color={colors.textSubtle} />
                    <Text style={[styles.metaText, { color: colors.textMuted }]}>
                      {fmtDateTime(order.bookingDateTime || order.bookingDates?.[0] || order.createdAt)}
                    </Text>
                  </View>
                  {order.peopleCount || order.totalPersons ? (
                    <View style={styles.metaItem}>
                      <Ionicons name="people-outline" size={14} color={colors.textSubtle} />
                      <Text style={[styles.metaText, { color: colors.textMuted }]}>
                        {order.peopleCount || order.totalPersons} guests
                      </Text>
                    </View>
                  ) : null}
                  {address ? (
                    <View style={styles.metaItem}>
                      <Ionicons name="location-outline" size={14} color={colors.textSubtle} />
                      <Text style={[styles.metaText, { color: colors.textMuted }]} numberOfLines={2}>
                        {address}
                      </Text>
                    </View>
                  ) : null}
                </View>

                {/* Payment Summary */}
                <View
                  style={[
                    styles.payBox,
                    { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.payCol}>
                    <Text style={[styles.payLabel, { color: colors.textSubtle }]}>Total</Text>
                    <Text style={[styles.payVal, { color: colors.text }]}>{fmtInr(total)}</Text>
                  </View>
                  <View style={styles.payCol}>
                    <Text style={[styles.payLabel, { color: colors.textSubtle }]}>Paid</Text>
                    <Text style={[styles.payVal, { color: colors.success }]}>{fmtInr(paid)}</Text>
                  </View>
                  <View style={styles.payCol}>
                    <Text style={[styles.payLabel, { color: colors.textSubtle }]}>Due</Text>
                    <Text
                      style={[
                        styles.payVal,
                        { color: due > 0 ? colors.warning : colors.textMuted },
                      ]}
                    >
                      {fmtInr(due)}
                    </Text>
                  </View>
                </View>

                {/* Step status pills */}
                <View style={styles.statusRow}>
                  <Badge
                    label={order.adminVerify ? "Order Verified" : "Awaiting Verification"}
                    tone={order.adminVerify ? "success" : "warning"}
                  />
                  <Badge label={serviceStatusLabel(order.serviceStatus)} tone="neutral" />
                </View>

                {/* Actions for active orders */}
                {!done && !cancelled ? (
                  <View style={[styles.actionsBox, { borderTopColor: colors.border }]}>
                    {!order.adminVerify ? (
                      <Button
                        label="Verify Order"
                        icon="checkmark-circle-outline"
                        size="sm"
                        loading={isBusy}
                        onPress={() =>
                          runAction(order.id, "Order verified successfully.", () =>
                            verifyVendorOrder(activeService, profile.id, order.id),
                          )
                        }
                      />
                    ) : null}

                    {due > 0 ? (
                      <View style={styles.inlineRow}>
                        <Input
                          placeholder={`Cash amount (due ${due})`}
                          keyboardType="numeric"
                          value={cashInputs[order.id] ?? ""}
                          onChangeText={(val) =>
                            setCashInputs((prev) => ({ ...prev, [order.id]: val }))
                          }
                          style={{ flex: 1 }}
                        />
                        <Button
                          label="Record Cash"
                          variant="secondary"
                          size="sm"
                          loading={isBusy}
                          onPress={() => {
                            const amt = Number(cashInputs[order.id] || due);
                            if (!Number.isFinite(amt) || amt <= 0) {
                              setNotice({ type: "err", text: "Enter a valid cash amount." });
                              return;
                            }
                            runAction(order.id, `Recorded ${fmtInr(amt)} cash payment.`, async () => {
                              await recordVendorCashPayment(
                                activeService,
                                profile.id,
                                order.id,
                                amt,
                                due,
                              );
                              setCashInputs((prev) => ({ ...prev, [order.id]: "" }));
                            });
                          }}
                        />
                      </View>
                    ) : null}

                    {order.serviceStatus === 0 ? (
                      <Button
                        label="Mark On the Way"
                        variant="secondary"
                        icon="navigate-outline"
                        size="sm"
                        loading={isBusy}
                        onPress={() =>
                          runAction(order.id, "Order marked as on the way.", () =>
                            markVendorOutForDelivery(activeService, profile.id, order.id),
                          )
                        }
                      />
                    ) : null}

                    {order.serviceStatus === 1 || order.serviceStatus === 2 ? (
                      <View style={styles.inlineRow}>
                        <Input
                          placeholder={order.serviceStatus === 1 ? "Start OTP" : "Complete OTP"}
                          keyboardType="number-pad"
                          maxLength={6}
                          value={otpInputs[order.id] ?? ""}
                          onChangeText={(val) =>
                            setOtpInputs((prev) => ({ ...prev, [order.id]: val }))
                          }
                          style={{ flex: 1 }}
                        />
                        <Button
                          label={order.serviceStatus === 1 ? "Start Service" : "Complete Job"}
                          size="sm"
                          loading={isBusy}
                          onPress={() => {
                            const otp = (otpInputs[order.id] ?? "").trim();
                            if (otp.length < 4) {
                              setNotice({ type: "err", text: "Enter the customer OTP code first." });
                              return;
                            }
                            const isStarting = order.serviceStatus === 1;
                            runAction(
                              order.id,
                              isStarting
                                ? "Service started successfully."
                                : "Booking marked completed!",
                              async () => {
                                if (isStarting) {
                                  await startVendorService(activeService, profile.id, order.id, otp);
                                } else {
                                  await endVendorService(activeService, profile.id, order.id, otp);
                                }
                                setOtpInputs((prev) => ({ ...prev, [order.id]: "" }));
                              },
                            );
                          }}
                        />
                      </View>
                    ) : null}

                    {cancelConfirmId === order.id ? (
                      <View
                        style={[
                          styles.confirmCancel,
                          { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                        ]}
                      >
                        <Text style={[styles.confirmText, { color: colors.text }]}>
                          Cancel order {order.orderNumber}?
                        </Text>
                        <View style={styles.confirmBtns}>
                          <Button
                            label="Keep Order"
                            variant="secondary"
                            size="sm"
                            onPress={() => setCancelConfirmId(null)}
                            style={{ flex: 1 }}
                          />
                          <Button
                            label="Confirm Cancel"
                            variant="danger"
                            size="sm"
                            loading={isBusy}
                            onPress={() =>
                              runAction(order.id, "Order cancelled.", async () => {
                                await cancelVendorOrder(activeService, profile.id, order.id);
                                setCancelConfirmId(null);
                              })
                            }
                            style={{ flex: 1 }}
                          />
                        </View>
                      </View>
                    ) : (
                      <Button
                        label="Cancel Order"
                        variant="ghost"
                        icon="close-circle-outline"
                        size="sm"
                        onPress={() => setCancelConfirmId(order.id)}
                      />
                    )}
                  </View>
                ) : null}
              </Card>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    padding: SPACING.lg,
    gap: SPACING.md,
    paddingBottom: 28,
  },
  filterRow: {
    gap: 8,
    paddingBottom: 4,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 12.5,
    fontWeight: "700",
  },
  card: {
    padding: 15,
    gap: 12,
  },
  head: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  orderNum: {
    fontSize: 15,
    fontWeight: "800",
  },
  orderTitle: {
    fontSize: 12.5,
    marginTop: 2,
  },
  metaList: {
    gap: 5,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  metaText: {
    flex: 1,
    fontSize: 12,
  },
  payBox: {
    flexDirection: "row",
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: 10,
  },
  payCol: {
    flex: 1,
    alignItems: "center",
  },
  payLabel: {
    fontSize: 10.5,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  payVal: {
    fontSize: 14,
    fontWeight: "800",
    marginTop: 2,
  },
  statusRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  actionsBox: {
    borderTopWidth: 1,
    paddingTop: 12,
    gap: 8,
  },
  inlineRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  confirmCancel: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  confirmText: {
    fontSize: 13,
    fontWeight: "700",
  },
  confirmBtns: {
    flexDirection: "row",
    gap: 8,
  },
});
