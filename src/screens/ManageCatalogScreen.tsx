import React, { useCallback, useEffect, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../theme/ThemeProvider";
import type { VendorServiceKey } from "../config/services";
import {
  addCateringCategory,
  addCateringClosedDate,
  addMarriageEventType,
  addMarriageClosedDate,
  deleteCateringClosedDate,
  deleteMarriageClosedDate,
  fetchAdminCategoriesForService,
  fetchVendorCategories,
  fetchVendorSchedule,
  saveCateringAvailability,
  saveMarriageAvailability,
  toggleCateringCategory,
  toggleMarriageEventType,
  type AdminCategoryItem,
  type AvailabilitySlot,
  type ClosedDateItem,
  type ServiceCategoryMapping,
  type VendorProfile,
} from "../lib/api";
import { fmtDate } from "../lib/format";
import { Badge, Button, Card, EmptyState, Input, NoticeBanner } from "../components/ui";
import { RADIUS, SPACING } from "../theme/tokens";

export function ManageCatalogScreen({
  activeService,
  profile,
}: {
  activeService: VendorServiceKey;
  profile: VendorProfile | null;
}) {
  const { colors } = useTheme();
  const [segment, setSegment] = useState<"categories" | "timing">("categories");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [adminCats, setAdminCats] = useState<AdminCategoryItem[]>([]);
  const [myCats, setMyCats] = useState<ServiceCategoryMapping[]>([]);
  const [selectedCatId, setSelectedCatId] = useState<string>("");
  const [catDesc, setCatDesc] = useState("");

  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [closedDates, setClosedDates] = useState<ClosedDateItem[]>([]);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("22:00");
  const [closeDate, setCloseDate] = useState("");
  const [closeReason, setCloseReason] = useState("");

  const isCatering = activeService === "halwae";
  const isMarriage = activeService === "marriage";
  const canEditCatalog = isCatering || isMarriage;

  const load = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    try {
      const [ac, mc, sched] = await Promise.all([
        fetchAdminCategoriesForService(activeService),
        fetchVendorCategories(activeService, profile.id),
        fetchVendorSchedule(activeService, profile.id),
      ]);
      setAdminCats(ac);
      setMyCats(mc);
      setSlots(sched.availabilities);
      setClosedDates(sched.closedDates);
      if (sched.availabilities[0]) {
        setStartTime(sched.availabilities[0].startTime.slice(0, 5));
        setEndTime(sched.availabilities[0].endTime.slice(0, 5));
      }
    } finally {
      setLoading(false);
    }
  }, [activeService, profile]);

  useEffect(() => {
    if (!profile) return;
    let cancelled = false;
    (async () => {
      try {
        const [ac, mc, sched] = await Promise.all([
          fetchAdminCategoriesForService(activeService),
          fetchVendorCategories(activeService, profile.id),
          fetchVendorSchedule(activeService, profile.id),
        ]);
        if (cancelled) return;
        setAdminCats(ac);
        setMyCats(mc);
        setSlots(sched.availabilities);
        setClosedDates(sched.closedDates);
        if (sched.availabilities[0]) {
          setStartTime(sched.availabilities[0].startTime.slice(0, 5));
          setEndTime(sched.availabilities[0].endTime.slice(0, 5));
        }
      } catch {
        // Ignore transient network errors on initial load
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeService, profile]);

  async function handleAddCategory() {
    if (!profile || !selectedCatId) {
      setNotice({ type: "err", text: "Choose a category from the list first." });
      return;
    }
    setNotice(null);
    try {
      if (isMarriage) {
        await addMarriageEventType(profile.id, selectedCatId, catDesc.trim() || undefined);
      } else {
        await addCateringCategory(profile.id, selectedCatId, catDesc.trim() || undefined);
      }
      setSelectedCatId("");
      setCatDesc("");
      setNotice({ type: "ok", text: isMarriage ? "Event type added to your venue." : "Category added to your menu." });
      load();
    } catch (e) {
      setNotice({ type: "err", text: e instanceof Error ? e.message : "Could not add category." });
    }
  }

  async function handleToggle(item: ServiceCategoryMapping) {
    if (!profile || !canEditCatalog) return;
    try {
      if (isMarriage) {
        await toggleMarriageEventType(profile.id, item.id, !item.status);
      } else {
        await toggleCateringCategory(profile.id, item.id, !item.status);
      }
      load();
    } catch (e) {
      setNotice({ type: "err", text: e instanceof Error ? e.message : "Failed to update status." });
    }
  }

  async function handleSaveTiming() {
    if (!profile) return;
    try {
      if (isMarriage) {
        await saveMarriageAvailability(profile.id, startTime.trim(), endTime.trim(), slots[0]?.id);
      } else {
        await saveCateringAvailability(profile.id, startTime.trim(), endTime.trim(), slots[0]?.id);
      }
      setNotice({ type: "ok", text: "Daily working hours saved." });
      load();
    } catch (e) {
      setNotice({ type: "err", text: e instanceof Error ? e.message : "Could not save timing." });
    }
  }

  async function handleAddCloseDate() {
    if (!profile || !/^\d{4}-\d{2}-\d{2}$/.test(closeDate.trim())) {
      setNotice({ type: "err", text: "Enter date in YYYY-MM-DD format (e.g. 2026-12-31)." });
      return;
    }
    try {
      if (isMarriage) {
        await addMarriageClosedDate(profile.id, closeDate.trim(), closeReason.trim() || undefined);
      } else {
        await addCateringClosedDate(profile.id, closeDate.trim(), closeReason.trim() || undefined);
      }
      setCloseDate("");
      setCloseReason("");
      setNotice({ type: "ok", text: "Closed date marked." });
      load();
    } catch (e) {
      setNotice({ type: "err", text: e instanceof Error ? e.message : "Failed to add closed date." });
    }
  }

  async function handleDeleteCloseDate(id: string) {
    if (!profile) return;
    try {
      if (isMarriage) {
        await deleteMarriageClosedDate(profile.id, id);
      } else {
        await deleteCateringClosedDate(profile.id, id);
      }
      load();
    } catch (e) {
      setNotice({ type: "err", text: e instanceof Error ? e.message : "Could not remove date." });
    }
  }

  if (!profile) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.scroll}>
        <EmptyState
          icon="pricetags-outline"
          title="Profile required"
          subtitle="Submit your partner profile first to configure categories, menus, and working hours."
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
        <RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.primary} />
      }
    >
      {/* Segment Switch */}
      <View
        style={[
          styles.segmentWrap,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        {(
          [
            { key: "categories", label: "Categories & Menus" },
            { key: "timing", label: "Hours & Off-Dates" },
          ] as const
        ).map((s) => {
          const active = segment === s.key;
          return (
            <Pressable
              key={s.key}
              onPress={() => setSegment(s.key)}
              style={[
                styles.segmentBtn,
                active ? { backgroundColor: colors.primary } : undefined,
              ]}
            >
              <Text
                style={[
                  styles.segmentText,
                  { color: active ? "#FFFFFF" : colors.textMuted },
                ]}
              >
                {s.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {notice ? (
        <NoticeBanner type={notice.type} text={notice.text} onDismiss={() => setNotice(null)} />
      ) : null}

      {segment === "categories" ? (
        <>
          {isCatering ? (
            <Card style={styles.card}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Add Category</Text>
              {adminCats.length === 0 ? (
                <Text style={[styles.muted, { color: colors.textMuted }]}>
                  No categories returned from admin-service yet. Pull to refresh or add in web-admin.
                </Text>
              ) : (
                <View style={styles.chipsWrap}>
                  {adminCats.map((cat) => {
                    const active = selectedCatId === cat.id;
                    return (
                      <Pressable
                        key={cat.id}
                        onPress={() => setSelectedCatId(cat.id)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: active ? colors.primary : colors.surfaceAlt,
                            borderColor: active ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            { color: active ? "#FFFFFF" : colors.text },
                          ]}
                        >
                          {cat.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
              <Input
                placeholder="Short menu note (optional)"
                value={catDesc}
                onChangeText={setCatDesc}
              />
              <Button label="Add to My Menu" icon="add-circle-outline" onPress={handleAddCategory} />
            </Card>
          ) : (
            <NoticeBanner
              type="warn"
              text="Adding or editing categories for this vertical is managed from web-vendor; you can view active categories below."
            />
          )}

          <Card style={styles.card}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Active Categories ({myCats.length})
            </Text>
            {myCats.length === 0 ? (
              <Text style={[styles.muted, { color: colors.textSubtle }]}>
                No service categories mapped yet.
              </Text>
            ) : (
              <View style={{ gap: 10 }}>
                {myCats.map((c) => (
                  <View key={c.id} style={[styles.rowItem, { borderTopColor: colors.border }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.rowTitle, { color: colors.text }]}>
                        {c.categoryName || "Service Category"}
                      </Text>
                      {c.description ? (
                        <Text style={[styles.muted, { color: colors.textMuted }]} numberOfLines={2}>
                          {c.description}
                        </Text>
                      ) : null}
                    </View>
                    {isCatering ? (
                      <Switch
                        value={c.status}
                        onValueChange={() => handleToggle(c)}
                        trackColor={{ false: colors.borderStrong, true: colors.primary }}
                      />
                    ) : (
                      <Badge label={c.status ? "Active" : "Paused"} tone={c.status ? "success" : "neutral"} />
                    )}
                  </View>
                ))}
              </View>
            )}
          </Card>
        </>
      ) : (
        <>
          <Card style={styles.card}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Daily Working Hours</Text>
            <View style={styles.btnRow}>
              <Input
                label="Start (HH:MM)"
                placeholder="09:00"
                value={startTime}
                onChangeText={setStartTime}
                style={{ flex: 1 }}
              />
              <Input
                label="End (HH:MM)"
                placeholder="22:00"
                value={endTime}
                onChangeText={setEndTime}
                style={{ flex: 1 }}
              />
            </View>
            {isCatering ? (
              <Button label="Save Working Hours" icon="time-outline" onPress={handleSaveTiming} />
            ) : null}
          </Card>

          <Card style={styles.card}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Closed / Blocked Dates ({closedDates.length})
            </Text>
            {isCatering ? (
              <View style={{ gap: 10 }}>
                <Input
                  label="Date (YYYY-MM-DD)"
                  placeholder="2026-12-31"
                  value={closeDate}
                  onChangeText={setCloseDate}
                />
                <Input
                  label="Reason (Optional)"
                  placeholder="Personal event / Maintenance"
                  value={closeReason}
                  onChangeText={setCloseReason}
                />
                <Button
                  label="Mark Date Closed"
                  variant="secondary"
                  icon="calendar-clear-outline"
                  onPress={handleAddCloseDate}
                />
              </View>
            ) : null}
            {closedDates.length === 0 ? (
              <Text style={[styles.muted, { color: colors.textSubtle, marginTop: 6 }]}>
                No upcoming closed dates.
              </Text>
            ) : (
              <View style={{ gap: 8, marginTop: 6 }}>
                {closedDates.map((d) => (
                  <View key={d.id} style={[styles.rowItem, { borderTopColor: colors.border }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.rowTitle, { color: colors.text }]}>
                        {fmtDate(d.closeDate)}
                      </Text>
                      {d.reason ? (
                        <Text style={[styles.muted, { color: colors.textMuted }]}>{d.reason}</Text>
                      ) : null}
                    </View>
                    {isCatering ? (
                      <Pressable onPress={() => handleDeleteCloseDate(d.id)} hitSlop={8}>
                        <Ionicons name="trash-outline" size={18} color={colors.danger} />
                      </Pressable>
                    ) : null}
                  </View>
                ))}
              </View>
            )}
          </Card>
        </>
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
  segmentWrap: {
    flexDirection: "row",
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    alignItems: "center",
  },
  segmentText: {
    fontSize: 13,
    fontWeight: "700",
  },
  card: {
    padding: SPACING.lg,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: "800",
  },
  muted: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: "700",
  },
  rowItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderTopWidth: 1,
    paddingTop: 10,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  btnRow: {
    flexDirection: "row",
    gap: 10,
  },
});
