import React, { useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../theme/ThemeProvider";
import type { VendorServiceKey } from "../config/services";
import {
  requestVendorPayout,
  saveVendorAccount,
  type VendorAccount,
  type VendorBalance,
  type VendorLedger,
  type VendorPayout,
  type VendorProfile,
} from "../lib/api";
import { fmtDateTime, fmtInr } from "../lib/format";
import { Badge, Button, Card, EmptyState, Input, NoticeBanner } from "../components/ui";
import { RADIUS, SPACING } from "../theme/tokens";

export function FinanceScreen({
  activeService,
  profile,
  balance,
  account,
  payouts,
  ledgers,
  loading,
  onRefresh,
}: {
  activeService: VendorServiceKey;
  profile: VendorProfile | null;
  balance: VendorBalance | null;
  account: VendorAccount | null;
  payouts: VendorPayout[];
  ledgers: VendorLedger[];
  loading: boolean;
  onRefresh: () => void;
}) {
  const { colors } = useTheme();
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Payout request form
  const [payoutAmt, setPayoutAmt] = useState("");
  const [payoutMode, setPayoutMode] = useState<"BANK" | "UPI">("BANK");

  // Bank / UPI account edit form
  const [editingAccount, setEditingAccount] = useState(!account);
  const [method, setMethod] = useState<"BANK" | "UPI" | "BOTH">(account?.payoutMethod ?? "BANK");
  const [holder, setHolder] = useState(account?.accountHolderName ?? "");
  const [accNum, setAccNum] = useState(account?.accountNumber ?? "");
  const [ifsc, setIfsc] = useState(account?.ifscCode ?? "");
  const [bankName, setBankName] = useState(account?.bankName ?? "");
  const [upiId, setUpiId] = useState(account?.upiId ?? "");

  const avail = Number(balance?.currentBalance ?? balance?.availableBalance ?? 0);
  const totalEarned = Number(
    balance?.totalEarnings ?? balance?.totalNetEarned ?? balance?.totalEarned ?? 0,
  );
  const pendingPayout = Number(balance?.pendingPayoutAmount ?? 0);
  const withdrawn = Number(balance?.totalWithdrawn ?? 0);

  async function handlePayout() {
    if (!profile) return;
    const amt = payoutAmt.trim() ? Number(payoutAmt) : undefined;
    if (amt !== undefined && (!Number.isFinite(amt) || amt <= 0)) {
      setNotice({ type: "err", text: "Enter a valid payout amount." });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      await requestVendorPayout(activeService, profile.id, amt, payoutMode);
      setPayoutAmt("");
      setNotice({ type: "ok", text: "Payout request submitted. Admin will process it soon." });
      onRefresh();
    } catch (e) {
      setNotice({ type: "err", text: e instanceof Error ? e.message : "Could not request payout." });
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveAccount() {
    if (!profile) return;
    if ((method === "BANK" || method === "BOTH") && (!holder.trim() || !accNum.trim() || !ifsc.trim())) {
      setNotice({ type: "err", text: "Fill account holder name, account number, and IFSC code." });
      return;
    }
    if ((method === "UPI" || method === "BOTH") && !upiId.trim()) {
      setNotice({ type: "err", text: "Enter your UPI ID." });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      await saveVendorAccount(activeService, profile.id, Boolean(account?.id), {
        payoutMethod: method,
        accountHolderName: holder.trim() || undefined,
        accountNumber: accNum.trim() || undefined,
        ifscCode: ifsc.trim().toUpperCase() || undefined,
        bankName: bankName.trim() || undefined,
        upiId: upiId.trim() || undefined,
      });
      setEditingAccount(false);
      setNotice({ type: "ok", text: "Payout account saved successfully." });
      onRefresh();
    } catch (e) {
      setNotice({ type: "err", text: e instanceof Error ? e.message : "Failed to save bank details." });
    } finally {
      setBusy(false);
    }
  }

  const payoutStatusBadge = (s?: number) => {
    if (s === 2 || s === 3) return { label: "Paid", tone: "success" as const };
    if (s === 4 || s === 5) return { label: "Failed", tone: "danger" as const };
    return { label: "Pending", tone: "warning" as const };
  };

  if (!profile) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.scroll}>
        <EmptyState
          icon="wallet-outline"
          title="Wallet unlocks after KYC"
          subtitle="Create and verify your partner profile to track earnings, link your bank account, and request payouts."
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
      {/* Hero Wallet Card */}
      <View style={[styles.walletHero, { backgroundColor: colors.primary }]}>
        <View style={styles.heroBlob} />
        <Text style={styles.heroLabel}>Available Balance</Text>
        <Text style={styles.heroValue}>{fmtInr(avail)}</Text>
        <View style={styles.heroGrid}>
          <View style={styles.heroMetric}>
            <Text style={styles.metricLabel}>Total Earnings</Text>
            <Text style={styles.metricVal}>{fmtInr(totalEarned)}</Text>
          </View>
          <View style={styles.heroMetric}>
            <Text style={styles.metricLabel}>Pending</Text>
            <Text style={styles.metricVal}>{fmtInr(pendingPayout)}</Text>
          </View>
          <View style={styles.heroMetric}>
            <Text style={styles.metricLabel}>Withdrawn</Text>
            <Text style={styles.metricVal}>{fmtInr(withdrawn)}</Text>
          </View>
        </View>
      </View>

      {notice ? (
        <NoticeBanner type={notice.type} text={notice.text} onDismiss={() => setNotice(null)} />
      ) : null}

      {/* Request Payout */}
      <Card style={styles.card}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Request Payout</Text>
        <Text style={[styles.sectionSub, { color: colors.textMuted }]}>
          Leave amount blank to withdraw full available balance.
        </Text>
        <View style={styles.modeRow}>
          {(["BANK", "UPI"] as const).map((m) => {
            const active = payoutMode === m;
            return (
              <Pressable
                key={m}
                onPress={() => setPayoutMode(m)}
                style={[
                  styles.modeChip,
                  {
                    backgroundColor: active ? colors.primarySoft : colors.surfaceAlt,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Ionicons
                  name={m === "BANK" ? "business-outline" : "flash-outline"}
                  size={14}
                  color={active ? colors.primary : colors.textMuted}
                />
                <Text style={[styles.modeText, { color: active ? colors.primary : colors.textMuted }]}>
                  {m === "BANK" ? "Bank Transfer" : "UPI Transfer"}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Input
          placeholder={`Amount in ₹ (max ${avail})`}
          keyboardType="numeric"
          icon="cash-outline"
          value={payoutAmt}
          onChangeText={setPayoutAmt}
        />
        <Button
          label="Submit Payout Request"
          icon="arrow-up-circle-outline"
          loading={busy}
          onPress={handlePayout}
        />
      </Card>

      {/* Bank / UPI Account */}
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Payout Account</Text>
          {account && !editingAccount ? (
            <Pressable onPress={() => setEditingAccount(true)}>
              <Text style={[styles.linkText, { color: colors.primary }]}>Edit</Text>
            </Pressable>
          ) : null}
        </View>

        {account && !editingAccount ? (
          <View style={{ gap: 6 }}>
            <Badge
              label={account.verificationStatus === 2 ? "Account Verified" : "Pending Verification"}
              tone={account.verificationStatus === 2 ? "success" : "warning"}
            />
            {account.accountHolderName ? (
              <Text style={[styles.detailLine, { color: colors.text }]}>
                {account.accountHolderName}
              </Text>
            ) : null}
            {account.accountNumber ? (
              <Text style={[styles.detailMuted, { color: colors.textMuted }]}>
                {account.bankName ? `${account.bankName} · ` : ""}A/C ••••
                {account.accountNumber.slice(-4)} · {account.ifscCode}
              </Text>
            ) : null}
            {account.upiId ? (
              <Text style={[styles.detailMuted, { color: colors.textMuted }]}>
                UPI: {account.upiId}
              </Text>
            ) : null}
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            <View style={styles.modeRow}>
              {(["BANK", "UPI", "BOTH"] as const).map((m) => {
                const active = method === m;
                return (
                  <Pressable
                    key={m}
                    onPress={() => setMethod(m)}
                    style={[
                      styles.modeChip,
                      {
                        backgroundColor: active ? colors.primarySoft : colors.surfaceAlt,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.modeText,
                        { color: active ? colors.primary : colors.textMuted },
                      ]}
                    >
                      {m}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {(method === "BANK" || method === "BOTH") ? (
              <>
                <Input label="Account Holder Name" value={holder} onChangeText={setHolder} />
                <Input
                  label="Account Number"
                  keyboardType="number-pad"
                  value={accNum}
                  onChangeText={setAccNum}
                />
                <Input
                  label="IFSC Code"
                  autoCapitalize="characters"
                  value={ifsc}
                  onChangeText={setIfsc}
                />
                <Input label="Bank Name (Optional)" value={bankName} onChangeText={setBankName} />
              </>
            ) : null}
            {(method === "UPI" || method === "BOTH") ? (
              <Input
                label="UPI ID"
                placeholder="name@upi"
                autoCapitalize="none"
                value={upiId}
                onChangeText={setUpiId}
              />
            ) : null}
            <View style={styles.btnRow}>
              {account ? (
                <Button
                  label="Cancel"
                  variant="secondary"
                  onPress={() => setEditingAccount(false)}
                  style={{ flex: 1 }}
                />
              ) : null}
              <Button
                label="Save Account"
                loading={busy}
                onPress={handleSaveAccount}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        )}
      </Card>

      {/* Payout History */}
      <Card style={styles.card}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Payout History ({payouts.length})
        </Text>
        {payouts.length === 0 ? (
          <Text style={[styles.sectionSub, { color: colors.textSubtle }]}>
            No payouts requested yet.
          </Text>
        ) : (
          <View style={{ gap: 10 }}>
            {payouts.slice(0, 10).map((p) => {
              const b = payoutStatusBadge(p.payoutStatus ?? p.status);
              return (
                <View key={p.id} style={[styles.listRow, { borderTopColor: colors.border }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.listTitle, { color: colors.text }]}>
                      {p.payoutNumber || "Payout Request"}
                    </Text>
                    <Text style={[styles.listSub, { color: colors.textSubtle }]}>
                      {p.transferMode || p.payoutMethod || "BANK"} · {fmtDateTime(p.createdAt)}
                    </Text>
                  </View>
                  <View style={{ alignItems: "flex-end", gap: 4 }}>
                    <Text style={[styles.listAmt, { color: colors.text }]}>
                      {fmtInr(p.requestedAmount ?? p.amount)}
                    </Text>
                    <Badge label={b.label} tone={b.tone} />
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </Card>

      {/* Ledger */}
      <Card style={styles.card}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Recent Ledger ({ledgers.length})
        </Text>
        {ledgers.length === 0 ? (
          <Text style={[styles.sectionSub, { color: colors.textSubtle }]}>
            Wallet transactions will appear once bookings complete.
          </Text>
        ) : (
          <View style={{ gap: 10 }}>
            {ledgers.slice(0, 12).map((l) => {
              const isCredit = l.entryType === 1;
              return (
                <View key={l.id} style={[styles.listRow, { borderTopColor: colors.border }]}>
                  <View
                    style={[
                      styles.ledgerIcon,
                      { backgroundColor: isCredit ? colors.successSoft : colors.dangerSoft },
                    ]}
                  >
                    <Ionicons
                      name={isCredit ? "arrow-down" : "arrow-up"}
                      size={14}
                      color={isCredit ? colors.success : colors.danger}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.listTitle, { color: colors.text }]} numberOfLines={1}>
                      {l.description || l.remarks || (isCredit ? "Booking Earning" : "Payout Debit")}
                    </Text>
                    <Text style={[styles.listSub, { color: colors.textSubtle }]}>
                      {fmtDateTime(l.createdAt)}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.listAmt,
                      { color: isCredit ? colors.success : colors.danger },
                    ]}
                  >
                    {isCredit ? "+" : "-"}
                    {fmtInr(l.netAmount ?? l.amount)}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    padding: SPACING.lg,
    gap: SPACING.md,
    paddingBottom: 28,
  },
  walletHero: {
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    overflow: "hidden",
    position: "relative",
    gap: 6,
  },
  heroBlob: {
    position: "absolute",
    right: -30,
    top: -30,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  heroLabel: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 12,
    fontWeight: "600",
  },
  heroValue: {
    color: "#FFFFFF",
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -0.6,
  },
  heroGrid: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.18)",
  },
  heroMetric: {
    flex: 1,
  },
  metricLabel: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 11,
  },
  metricVal: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
    marginTop: 2,
  },
  card: {
    padding: SPACING.lg,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: "800",
  },
  sectionSub: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  linkText: {
    fontSize: 13,
    fontWeight: "700",
  },
  modeRow: {
    flexDirection: "row",
    gap: 8,
  },
  modeChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  modeText: {
    fontSize: 12.5,
    fontWeight: "700",
  },
  detailLine: {
    fontSize: 14,
    fontWeight: "700",
  },
  detailMuted: {
    fontSize: 12.5,
  },
  btnRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  listRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderTopWidth: 1,
    paddingTop: 10,
  },
  listTitle: {
    fontSize: 13.5,
    fontWeight: "700",
  },
  listSub: {
    fontSize: 11.5,
    marginTop: 1,
  },
  listAmt: {
    fontSize: 14,
    fontWeight: "800",
  },
  ledgerIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
});
