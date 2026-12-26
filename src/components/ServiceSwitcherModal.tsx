import React from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../theme/ThemeProvider";
import { VENDOR_SERVICES, type VendorServiceKey } from "../config/services";
import { Badge } from "./ui";
import { RADIUS, SPACING } from "../theme/tokens";

export function ServiceSwitcherModal({
  visible,
  activeService,
  onSelect,
  onClose,
}: {
  visible: boolean;
  activeService: VendorServiceKey;
  onSelect: (key: VendorServiceKey) => void;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const live = VENDOR_SERVICES.filter((s) => s.live);
  const upcoming = VENDOR_SERVICES.filter((s) => !s.live);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={onClose}>
        <Pressable
          onPress={() => {}}
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              paddingBottom: Math.max(insets.bottom, 16) + 8,
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: colors.borderStrong }]} />
          <View style={styles.header}>
            <View>
              <Text style={[styles.title, { color: colors.text }]}>Switch Partner Service</Text>
              <Text style={[styles.sub, { color: colors.textMuted }]}>
                Manage bookings, KYC & payouts per service vertical
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: colors.surfaceAlt }]}
            >
              <Ionicons name="close" size={18} color={colors.textMuted} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={styles.scroll}>
            <Text style={[styles.groupLabel, { color: colors.textSubtle }]}>
              LIVE SERVICES ({live.length})
            </Text>
            <View style={styles.list}>
              {live.map((svc) => {
                const selected = svc.key === activeService;
                return (
                  <Pressable
                    key={svc.key}
                    onPress={() => {
                      onSelect(svc.key);
                      onClose();
                    }}
                    style={({ pressed }) => [
                      styles.item,
                      {
                        backgroundColor: selected ? colors.primarySoft : colors.surfaceAlt,
                        borderColor: selected ? colors.primary : colors.border,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.svcIcon,
                        { backgroundColor: selected ? colors.primary : colors.surface },
                      ]}
                    >
                      <Ionicons
                        name={svc.icon}
                        size={19}
                        color={selected ? "#FFFFFF" : colors.primary}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.svcLabel, { color: colors.text }]}>{svc.label}</Text>
                      <Text style={[styles.svcBlurb, { color: colors.textMuted }]} numberOfLines={1}>
                        {svc.blurb}
                      </Text>
                    </View>
                    {selected ? (
                      <Ionicons name="checkmark-circle" size={22} color={colors.primary} />
                    ) : (
                      <Badge label="Live" tone="success" />
                    )}
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.groupLabel, { color: colors.textSubtle, marginTop: 18 }]}>
              COMING SOON ({upcoming.length})
            </Text>
            <View style={styles.list}>
              {upcoming.map((svc) => (
                <View
                  key={svc.key}
                  style={[
                    styles.item,
                    {
                      backgroundColor: colors.surfaceAlt,
                      borderColor: colors.border,
                      opacity: 0.65,
                    },
                  ]}
                >
                  <View style={[styles.svcIcon, { backgroundColor: colors.surface }]}>
                    <Ionicons name={svc.icon} size={18} color={colors.textSubtle} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.svcLabel, { color: colors.textMuted }]}>{svc.label}</Text>
                    <Text style={[styles.svcBlurb, { color: colors.textSubtle }]} numberOfLines={1}>
                      {svc.category} vertical
                    </Text>
                  </View>
                  <Badge label="Soon" tone="neutral" />
                </View>
              ))}
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    maxHeight: "82%",
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    borderTopWidth: 1,
    paddingHorizontal: SPACING.lg,
    paddingTop: 10,
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 14,
    gap: 10,
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  sub: {
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    flexGrow: 0,
  },
  groupLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  list: {
    gap: 8,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  svcIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  svcLabel: {
    fontSize: 14,
    fontWeight: "700",
  },
  svcBlurb: {
    fontSize: 11.5,
    marginTop: 1,
  },
});
