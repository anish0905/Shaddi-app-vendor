import React, { useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../theme/ThemeProvider";
import { useAuth } from "../lib/auth";
import { getServiceByKey, VENDOR_SERVICES, type VendorServiceKey } from "../config/services";
import type { VendorProfile } from "../lib/api";
import { formatPhone, initials } from "../lib/format";
import { Badge, Button, Card, Input, NoticeBanner } from "../components/ui";
import { RADIUS, SPACING } from "../theme/tokens";

export function ProfileScreen({
  activeService,
  profile,
  onOpenApply,
  onOpenCatalog,
  onSelectService,
}: {
  activeService: VendorServiceKey;
  profile: VendorProfile | null;
  onOpenApply: () => void;
  onOpenCatalog: () => void;
  onSelectService: (key: VendorServiceKey) => void;
}) {
  const { colors, isDark, toggleTheme } = useTheme();
  const { session, serverHost, updateServerHost, signOut } = useAuth();
  const svc = getServiceByKey(activeService);

  const [hostInput, setHostInput] = useState(serverHost ?? "");
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  async function saveHost() {
    await updateServerHost(hostInput.trim() || null);
    setNotice({
      type: "ok",
      text: hostInput.trim()
        ? `Backend host updated to ${hostInput.trim()}. Pull to refresh screens.`
        : "Reset backend host to default emulator/local address.",
    });
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={styles.scroll}
      showsVerticalScrollIndicator={false}
    >
      {/* Account Header */}
      <Card style={styles.accountCard}>
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <Text style={styles.avatarText}>{initials(profile?.name || svc.label)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.name, { color: colors.text }]}>
            {profile?.name || "Partner Account"}
          </Text>
          <Text style={[styles.sub, { color: colors.textMuted }]}>
            {formatPhone(session?.phone)} · {svc.label}
          </Text>
        </View>
        <Badge
          label={
            profile?.verificationStatus === 2
              ? "Verified"
              : profile?.verificationStatus === 1
                ? "Pending"
                : "New"
          }
          tone={
            profile?.verificationStatus === 2
              ? "success"
              : profile?.verificationStatus === 1
                ? "warning"
                : "neutral"
          }
        />
      </Card>

      {notice ? (
        <NoticeBanner type={notice.type} text={notice.text} onDismiss={() => setNotice(null)} />
      ) : null}

      {/* Management Shortcuts */}
      <Card style={styles.card}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Partner Controls</Text>
        <MenuRow
          icon="shield-checkmark-outline"
          title="Profile & KYC Status"
          subtitle="Documents, business details & approval status"
          onPress={onOpenApply}
        />
        <MenuRow
          icon="pricetags-outline"
          title="Menus, Categories & Timing"
          subtitle="Manage service catalog and blocked dates"
          onPress={onOpenCatalog}
        />
        <View style={[styles.menuRow, { borderTopColor: colors.border }]}>
          <View style={[styles.menuIcon, { backgroundColor: colors.primarySoft }]}>
            <Ionicons
              name={isDark ? "moon-outline" : "sunny-outline"}
              size={18}
              color={colors.primary}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.menuTitle, { color: colors.text }]}>Dark Mode</Text>
            <Text style={[styles.menuSub, { color: colors.textMuted }]}>
              Switch between light and executive dark theme
            </Text>
          </View>
          <Switch
            value={isDark}
            onValueChange={toggleTheme}
            trackColor={{ false: colors.borderStrong, true: colors.primary }}
          />
        </View>
      </Card>

      {/* Server Host Settings */}
      <Card style={styles.card}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Server Connection</Text>
        <Text style={[styles.sub, { color: colors.textMuted }]}>
          Current:{" "}
          {serverHost ||
            (Platform.OS === "android" ? "10.0.2.2 (Android emulator)" : "127.0.0.1 (local)")}
          . Enter your laptop Wi-Fi IP to test on a physical phone.
        </Text>
        <View style={styles.hostRow}>
          <Input
            placeholder="e.g. 192.168.1.12"
            autoCapitalize="none"
            autoCorrect={false}
            value={hostInput}
            onChangeText={setHostInput}
            style={{ flex: 1 }}
          />
          <Button label="Save" size="sm" onPress={saveHost} />
        </View>
      </Card>

      {/* All 15 Services Directory */}
      <Card style={styles.card}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          All Services ({VENDOR_SERVICES.length})
        </Text>
        <View style={styles.svcGrid}>
          {VENDOR_SERVICES.map((s) => {
            const active = s.key === activeService;
            return (
              <Pressable
                key={s.key}
                disabled={!s.live}
                onPress={() => onSelectService(s.key)}
                style={[
                  styles.svcChip,
                  {
                    backgroundColor: active ? colors.primarySoft : colors.surfaceAlt,
                    borderColor: active ? colors.primary : colors.border,
                    opacity: s.live ? 1 : 0.5,
                  },
                ]}
              >
                <Ionicons
                  name={s.icon}
                  size={14}
                  color={active ? colors.primary : s.live ? colors.text : colors.textSubtle}
                />
                <Text
                  style={[
                    styles.svcChipText,
                    { color: active ? colors.primary : colors.text },
                  ]}
                  numberOfLines={1}
                >
                  {s.short}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      {/* Sign Out */}
      {confirmSignOut ? (
        <Card accentColor={colors.danger} style={styles.card}>
          <Text style={[styles.menuTitle, { color: colors.text }]}>
            Sign out of Become Vendor?
          </Text>
          <View style={styles.btnRow}>
            <Button
              label="Cancel"
              variant="secondary"
              size="sm"
              onPress={() => setConfirmSignOut(false)}
              style={{ flex: 1 }}
            />
            <Button
              label="Sign Out"
              variant="danger"
              size="sm"
              onPress={signOut}
              style={{ flex: 1 }}
            />
          </View>
        </Card>
      ) : (
        <Button
          label="Sign Out"
          variant="secondary"
          icon="log-out-outline"
          onPress={() => setConfirmSignOut(true)}
        />
      )}
    </ScrollView>
  );
}

function MenuRow({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.menuRow,
        { borderTopColor: colors.border, opacity: pressed ? 0.72 : 1 },
      ]}
    >
      <View style={[styles.menuIcon, { backgroundColor: colors.primarySoft }]}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.menuTitle, { color: colors.text }]}>{title}</Text>
        <Text style={[styles.menuSub, { color: colors.textMuted }]}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textSubtle} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: {
    padding: SPACING.lg,
    gap: SPACING.md,
    paddingBottom: 28,
  },
  accountCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: SPACING.lg,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
  },
  name: {
    fontSize: 16,
    fontWeight: "800",
  },
  sub: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 1,
  },
  card: {
    padding: SPACING.lg,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderTopWidth: 1,
    paddingTop: 11,
  },
  menuIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  menuSub: {
    fontSize: 11.5,
    marginTop: 1,
  },
  hostRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  svcGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  svcChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  svcChipText: {
    fontSize: 12,
    fontWeight: "700",
  },
  btnRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
});
