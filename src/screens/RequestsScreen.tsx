import React, { useEffect, useState } from "react";
import { Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../theme/ThemeProvider";
import type { VendorServiceKey } from "../config/services";
import {
  cancelMarriageVisitVendor,
  endMarriageVisit,
  fetchMarriageVisits,
  sendVendorQuote,
  updateVendorRequestStatus,
  verifyMarriageVisitOtp,
  type MarriageVisitItem,
  type VendorProfile,
  type VendorRequestItem,
} from "../lib/api";
import { fmtDate, fmtInr } from "../lib/format";
import { Badge, Button, Card, EmptyState, Input, NoticeBanner } from "../components/ui";
import { RADIUS, SPACING } from "../theme/tokens";

export function RequestsScreen({
  activeService,
  profile,
  requests,
  loading,
  onRefresh,
}: {
  activeService: VendorServiceKey;
  profile: VendorProfile | null;
  requests: VendorRequestItem[];
  loading: boolean;
  onRefresh: () => void;
}) {
  const { colors } = useTheme();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [quoteTarget, setQuoteTarget] = useState<VendorRequestItem | null>(null);
  const [quoteTitle, setQuoteTitle] = useState("");
  const [quoteDesc, setQuoteDesc] = useState("");
  const [quoteBudget, setQuoteBudget] = useState("");

  const isMarriage = activeService === "marriage";
  const [tab, setTab] = useState<"requests" | "visits">("requests");
  const [visits, setVisits] = useState<MarriageVisitItem[]>([]);
  const [visitOtpMap, setVisitOtpMap] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isMarriage || !profile) return;
    let cancelled = false;
    (async () => {
      const list = await fetchMarriageVisits(profile.id);
      if (!cancelled) setVisits(list);
    })();
    return () => {
      cancelled = true;
    };
  }, [isMarriage, profile, loading]);

  async function reloadVisits() {
    if (!profile) return;
    setVisits(await fetchMarriageVisits(profile.id));
  }

  async function handleStatus(reqId: string, status: 2 | 4) {
    if (!profile) return;
    setBusyId(reqId);
    setNotice(null);
    try {
      await updateVendorRequestStatus(
        activeService,
        profile.id,
        reqId,
        status,
        status === 4 ? "Unavailable on requested dates" : undefined,
      );
      setNotice({
        type: "ok",
        text: status === 2 ? "Request accepted. You can now send a quote." : "Request declined.",
      });
      onRefresh();
    } catch (e) {
      setNotice({ type: "err", text: e instanceof Error ? e.message : "Could not update request." });
    } finally {
      setBusyId(null);
    }
  }

  async function submitQuote() {
    if (!profile || !quoteTarget) return;
    const budgetNum = Number(quoteBudget);
    if (!quoteTitle.trim() || !Number.isFinite(budgetNum) || budgetNum <= 0) {
      setNotice({ type: "err", text: "Enter a quote title and valid budget amount." });
      return;
    }
    setBusyId(quoteTarget.id);
    setNotice(null);
    try {
      await sendVendorQuote(activeService, profile.id, quoteTarget.id, {
        title: quoteTitle.trim(),
        description: quoteDesc.trim() || "Custom partner package quote.",
        budget: budgetNum,
      });
      setQuoteTarget(null);
      setQuoteTitle("");
      setQuoteDesc("");
      setQuoteBudget("");
      setNotice({ type: "ok", text: "Quote sent to customer successfully!" });
      onRefresh();
    } catch (e) {
      setNotice({ type: "err", text: e instanceof Error ? e.message : "Failed to send quote." });
    } finally {
      setBusyId(null);
    }
  }

  const reqStatusBadge = (s: number) => {
    if (s === 2) return { label: "Accepted", tone: "info" as const };
    if (s === 3) return { label: "Booked", tone: "success" as const };
    if (s === 4) return { label: "Declined", tone: "danger" as const };
    return { label: "New Request", tone: "warning" as const };
  };

  if (!profile) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.bg }}
        contentContainerStyle={styles.scroll}
      >
        <EmptyState
          icon="mail-open-outline"
          title="Complete KYC to view requests"
          subtitle="Customer requirement requests and custom quote invitations show up here once your profile is active."
        />
      </ScrollView>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        {notice ? (
          <NoticeBanner type={notice.type} text={notice.text} onDismiss={() => setNotice(null)} />
        ) : null}

        {isMarriage ? (
          <View style={{ flexDirection: "row", gap: 8, marginBottom: 4 }}>
            <Button
              label={`Requests (${requests.length})`}
              size="sm"
              variant={tab === "requests" ? "primary" : "secondary"}
              onPress={() => setTab("requests")}
              style={{ flex: 1 }}
            />
            <Button
              label={`Site Visits (${visits.length})`}
              size="sm"
              variant={tab === "visits" ? "primary" : "secondary"}
              onPress={() => {
                setTab("visits");
                reloadVisits();
              }}
              style={{ flex: 1 }}
            />
          </View>
        ) : null}

        {isMarriage && tab === "visits" ? (
          visits.length === 0 ? (
            <EmptyState
              icon="location-outline"
              title="No venue site visits"
              subtitle="Scheduled customer site visits will appear here. Enter the customer's 6-digit OTP to start a visit."
            />
          ) : (
            <View style={{ gap: 12 }}>
              {visits.map((v) => {
                const stLabel =
                  v.visitStatus === 4 ? "Completed"
                    : v.visitStatus === 3 ? "In Progress"
                      : v.visitStatus === 2 ? "Ready"
                        : v.visitStatus === 5 ? "Cancelled"
                          : "Scheduled";
                const stTone =
                  v.visitStatus === 4 ? "success" as const
                    : v.visitStatus === 3 ? "info" as const
                      : v.visitStatus === 5 ? "danger" as const
                        : "warning" as const;
                return (
                  <Card key={v.id} style={styles.card}>
                    <View style={styles.head}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.title, { color: colors.text }]}>
                          {fmtDate(v.visitDate)} · {v.startTime.slice(0, 5)}–{v.endTime.slice(0, 5)}
                        </Text>
                        {v.visitRemarks ? (
                          <Text style={[styles.desc, { color: colors.textMuted }]}>{v.visitRemarks}</Text>
                        ) : null}
                      </View>
                      <Badge label={stLabel} tone={stTone} />
                    </View>
                    {(v.visitStatus === 1 || v.visitStatus === 2) ? (
                      <View style={{ gap: 8, marginTop: 8 }}>
                        <Input
                          label="Customer 6-digit Visit OTP"
                          placeholder="123456"
                          keyboardType="number-pad"
                          maxLength={6}
                          value={visitOtpMap[v.id] ?? ""}
                          onChangeText={(val) => setVisitOtpMap((p) => ({ ...p, [v.id]: val.replace(/\D/g, "").slice(0, 6) }))}
                        />
                        <View style={styles.btnRow}>
                          <Button
                            label="Verify OTP"
                            size="sm"
                            loading={busyId === v.id}
                            style={{ flex: 1 }}
                            onPress={async () => {
                              const otp = visitOtpMap[v.id] ?? "";
                              if (otp.length !== 6) {
                                setNotice({ type: "err", text: "Enter the 6-digit OTP from customer." });
                                return;
                              }
                              setBusyId(v.id);
                              try {
                                await verifyMarriageVisitOtp(profile.id, v.id, otp);
                                setNotice({ type: "ok", text: "Visit OTP verified! Visit is now In Progress." });
                                await reloadVisits();
                              } catch (e) {
                                setNotice({ type: "err", text: e instanceof Error ? e.message : "OTP invalid." });
                              } finally {
                                setBusyId(null);
                              }
                            }}
                          />
                          <Button
                            label="Cancel"
                            variant="secondary"
                            size="sm"
                            loading={busyId === v.id}
                            style={{ flex: 1 }}
                            onPress={async () => {
                              setBusyId(v.id);
                              try {
                                await cancelMarriageVisitVendor(profile.id, v.id, "Cancelled by venue partner");
                                setNotice({ type: "ok", text: "Visit cancelled." });
                                await reloadVisits();
                              } catch (e) {
                                setNotice({ type: "err", text: e instanceof Error ? e.message : "Failed." });
                              } finally {
                                setBusyId(null);
                              }
                            }}
                          />
                        </View>
                      </View>
                    ) : null}
                    {v.visitStatus === 3 ? (
                      <Button
                        label="Complete Site Visit"
                        size="sm"
                        loading={busyId === v.id}
                        style={{ marginTop: 8 }}
                        onPress={async () => {
                          setBusyId(v.id);
                          try {
                            await endMarriageVisit(profile.id, v.id, "Site visit completed");
                            setNotice({ type: "ok", text: "Site visit marked completed!" });
                            await reloadVisits();
                          } catch (e) {
                            setNotice({ type: "err", text: e instanceof Error ? e.message : "Failed." });
                          } finally {
                            setBusyId(null);
                          }
                        }}
                      />
                    ) : null}
                  </Card>
                );
              })}
            </View>
          )
        ) : requests.length === 0 ? (
          <EmptyState
            icon="mail-unread-outline"
            title="No incoming requests"
            subtitle="Pull down to refresh. When customers post custom event requirements matching your city, they will appear here."
          />
        ) : (
          <View style={{ gap: 12 }}>
            {requests.map((item) => {
              const badge = reqStatusBadge(item.status);
              const req = item.requirement;
              const isBusy = busyId === item.id;
              return (
                <Card key={item.id} style={styles.card}>
                  <View style={styles.head}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.title, { color: colors.text }]}>
                        {req?.title || "Customer Event Requirement"}
                      </Text>
                      {req?.description ? (
                        <Text style={[styles.desc, { color: colors.textMuted }]} numberOfLines={3}>
                          {req.description}
                        </Text>
                      ) : null}
                    </View>
                    <Badge label={badge.label} tone={badge.tone} />
                  </View>

                  <View style={styles.metaRow}>
                    {req?.peopleCount ? (
                      <View style={styles.metaChip}>
                        <Ionicons name="people-outline" size={13} color={colors.textSubtle} />
                        <Text style={[styles.metaText, { color: colors.textMuted }]}>
                          {req.peopleCount} guests
                        </Text>
                      </View>
                    ) : null}
                    {req?.budget ? (
                      <View style={styles.metaChip}>
                        <Ionicons name="cash-outline" size={13} color={colors.textSubtle} />
                        <Text style={[styles.metaText, { color: colors.textMuted }]}>
                          Budget {fmtInr(req.budget)}
                        </Text>
                      </View>
                    ) : null}
                    {req?.eventDate?.[0] ? (
                      <View style={styles.metaChip}>
                        <Ionicons name="calendar-outline" size={13} color={colors.textSubtle} />
                        <Text style={[styles.metaText, { color: colors.textMuted }]}>
                          {fmtDate(req.eventDate[0])}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {item.orderResponse ? (
                    <View
                      style={[
                        styles.quoteBox,
                        { backgroundColor: colors.successSoft, borderColor: colors.success },
                      ]}
                    >
                      <Text style={[styles.quoteLabel, { color: colors.success }]}>
                        Your Sent Quote
                      </Text>
                      <Text style={[styles.quoteTitle, { color: colors.text }]}>
                        {item.orderResponse.title} · {fmtInr(item.orderResponse.budget)}
                      </Text>
                      <Text style={[styles.quoteDesc, { color: colors.textMuted }]}>
                        {item.orderResponse.description}
                      </Text>
                    </View>
                  ) : null}

                  {item.status === 1 ? (
                    <View style={styles.btnRow}>
                      <Button
                        label="Decline"
                        variant="secondary"
                        size="sm"
                        loading={isBusy}
                        onPress={() => handleStatus(item.id, 4)}
                        style={{ flex: 1 }}
                      />
                      <Button
                        label="Accept Request"
                        size="sm"
                        icon="checkmark"
                        loading={isBusy}
                        onPress={() => handleStatus(item.id, 2)}
                        style={{ flex: 1 }}
                      />
                    </View>
                  ) : item.status === 2 && !item.orderResponse ? (
                    <Button
                      label="Send Custom Quote"
                      icon="send-outline"
                      size="sm"
                      onPress={() => {
                        setQuoteTarget(item);
                        setQuoteTitle(req?.title ? `Quote: ${req.title}` : "Custom Wedding Package");
                        setQuoteDesc("");
                        setQuoteBudget(req?.budget ? String(req.budget) : "");
                      }}
                    />
                  ) : null}
                </Card>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Quote Modal */}
      <Modal
        visible={Boolean(quoteTarget)}
        transparent
        animationType="slide"
        onRequestClose={() => setQuoteTarget(null)}
      >
        <Pressable
          style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]}
          onPress={() => setQuoteTarget(null)}
        >
          <Pressable
            onPress={() => {}}
            style={[
              styles.modalSheet,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>Send Custom Quote</Text>
            <Text style={[styles.desc, { color: colors.textMuted, marginBottom: 12 }]}>
              Share your package price and what&apos;s included for this event.
            </Text>
            <View style={{ gap: 12 }}>
              <Input
                label="Quote Title"
                placeholder="e.g. Royal Wedding Buffet (250 Guests)"
                value={quoteTitle}
                onChangeText={setQuoteTitle}
              />
              <Input
                label="Quoted Amount (₹)"
                placeholder="e.g. 85000"
                keyboardType="numeric"
                value={quoteBudget}
                onChangeText={setQuoteBudget}
              />
              <Input
                label="Package Details"
                placeholder="Include dishes, staff, setup notes..."
                multiline
                value={quoteDesc}
                onChangeText={setQuoteDesc}
              />
              <View style={styles.btnRow}>
                <Button
                  label="Cancel"
                  variant="secondary"
                  onPress={() => setQuoteTarget(null)}
                  style={{ flex: 1 }}
                />
                <Button
                  label="Send Quote"
                  icon="send"
                  loading={busyId === quoteTarget?.id}
                  onPress={submitQuote}
                  style={{ flex: 1 }}
                />
              </View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: {
    padding: SPACING.lg,
    gap: SPACING.md,
    paddingBottom: 28,
  },
  card: {
    padding: 15,
    gap: 10,
  },
  head: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  title: {
    fontSize: 15,
    fontWeight: "800",
  },
  desc: {
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 3,
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    fontWeight: "600",
  },
  quoteBox: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: 11,
    gap: 2,
  },
  quoteLabel: {
    fontSize: 10.5,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  quoteTitle: {
    fontSize: 13.5,
    fontWeight: "700",
  },
  quoteDesc: {
    fontSize: 12,
  },
  btnRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalSheet: {
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    borderTopWidth: 1,
    padding: SPACING.xl,
    paddingBottom: 28,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "800",
  },
});
