import React, { useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import {
  PhoneAuthProvider,
  RecaptchaVerifier,
  signInWithCredential,
  signInWithPhoneNumber,
  type ConfirmationResult,
} from "firebase/auth";
import { useTheme } from "../theme/ThemeProvider";
import { useAuth } from "../lib/auth";
import {
  getFirebaseAuth,
  isFirebaseConfigured,
  mapFirebaseOtpError,
  normalizeIndianPhone,
  phoneError,
} from "../lib/firebase";
import { LIVE_SERVICES } from "../config/services";
import { PhoneCaptchaModal } from "../components/auth/PhoneCaptchaModal";
import { Button, Card, Input, NoticeBanner } from "../components/ui";
import { RADIUS, SPACING } from "../theme/tokens";

type AuthTab = "firebase" | "test";
type OtpStep = "phone" | "code";

const RECAPTCHA_ID = "become-vendor-recaptcha-container";

export function LoginScreen() {
  const { colors, isDark, toggleTheme } = useTheme();
  const insets = useSafeAreaInsets();
  const { signInWithFirebaseIdToken, signInWithTestLogin, serverHost, updateServerHost } = useAuth();
  const firebaseReady = isFirebaseConfigured();

  const [tab, setTab] = useState<AuthTab>("firebase");
  const [selectedRole, setSelectedRole] = useState<number>(9); // Halwae/Catering default

  // Firebase Phone OTP state
  const [otpStep, setOtpStep] = useState<OtpStep>("phone");
  const [otpPhone, setOtpPhone] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpInfo, setOtpInfo] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(0);
  const [verificationId, setVerificationId] = useState<string | null>(null);
  const [captchaPhone, setCaptchaPhone] = useState<string | null>(null);
  const [captchaAttempt, setCaptchaAttempt] = useState(0);

  const webConfirmRef = useRef<ConfirmationResult | null>(null);
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  // Quick Test Login state
  const [testPhone, setTestPhone] = useState("");
  const [testUserId, setTestUserId] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [hostModalOpen, setHostModalOpen] = useState(false);
  const [hostDraft, setHostDraft] = useState(serverHost ?? "");

  // Countdown for OTP resend (30s)
  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [resendTimer]);

  // Cleanup web recaptcha on unmount
  useEffect(() => {
    return () => {
      if (Platform.OS === "web" && recaptchaRef.current) {
        try {
          recaptchaRef.current.clear();
        } catch {
          // ignore cleanup failure
        }
        recaptchaRef.current = null;
      }
    };
  }, []);

  function clearWebRecaptcha() {
    if (recaptchaRef.current) {
      try {
        recaptchaRef.current.clear();
      } catch {
        // ignore
      }
      recaptchaRef.current = null;
    }
  }

  function ensureWebRecaptcha(): RecaptchaVerifier {
    if (!recaptchaRef.current) {
      recaptchaRef.current = new RecaptchaVerifier(getFirebaseAuth(), RECAPTCHA_ID, {
        size: "invisible",
      });
    }
    return recaptchaRef.current;
  }

  async function handleSendOtp() {
    setErr(null);
    setOtpInfo(null);
    if (!firebaseReady) {
      setErr("Firebase configuration missing in app-vendor/.env.");
      return;
    }
    const full = normalizeIndianPhone(otpPhone);
    if (!full) {
      setErr(phoneError(otpPhone));
      return;
    }

    if (Platform.OS === "web") {
      setLoading(true);
      try {
        const result = await signInWithPhoneNumber(
          getFirebaseAuth(),
          full,
          ensureWebRecaptcha(),
        );
        webConfirmRef.current = result;
        setOtpPhone(full);
        setOtpStep("code");
        setOtpCode("");
        setResendTimer(30);
        setOtpInfo(`OTP sent — check SMS messages on ${full}.`);
      } catch (e) {
        clearWebRecaptcha();
        setErr(mapFirebaseOtpError(e));
      } finally {
        setLoading(false);
      }
      return;
    }

    // Native Android / iOS: open WebView reCAPTCHA modal
    setOtpPhone(full);
    setCaptchaAttempt((n) => n + 1);
    setCaptchaPhone(full);
  }

  async function handleVerifyOtp() {
    setErr(null);
    const cleanCode = otpCode.replace(/\D/g, "");
    if (!/^\d{6}$/.test(cleanCode)) {
      setErr("OTP must be exactly 6 digits.");
      return;
    }

    setLoading(true);
    try {
      let idToken = "";
      if (Platform.OS === "web") {
        if (!webConfirmRef.current) {
          throw new Error("Please request an OTP first.");
        }
        const credential = await webConfirmRef.current.confirm(cleanCode);
        idToken = await credential.user.getIdToken();
      } else {
        if (!verificationId) {
          throw new Error("Please request an OTP first.");
        }
        const cred = PhoneAuthProvider.credential(verificationId, cleanCode);
        const userCred = await signInWithCredential(getFirebaseAuth(), cred);
        idToken = await userCred.user.getIdToken();
      }

      await signInWithFirebaseIdToken(idToken, selectedRole, otpPhone);
    } catch (e) {
      setErr(mapFirebaseOtpError(e));
    } finally {
      setLoading(false);
    }
  }

  async function handleTestSignIn() {
    setErr(null);
    const cleanPhone = testPhone.replace(/\D/g, "");
    if (!cleanPhone && !testUserId.trim()) {
      setErr("Enter your registered 10-digit mobile number to continue.");
      return;
    }
    if (cleanPhone && cleanPhone.length < 10 && !testUserId.trim()) {
      setErr("Please enter a valid 10-digit phone number.");
      return;
    }

    setLoading(true);
    try {
      await signInWithTestLogin({
        role: selectedRole,
        phoneNumber: cleanPhone || undefined,
        userId: testUserId.trim() || undefined,
      });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not sign in right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function saveHost() {
    await updateServerHost(hostDraft.trim() || null);
    setHostModalOpen(false);
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            {
              paddingTop: Math.max(insets.top, 16) + 8,
              paddingBottom: Math.max(insets.bottom, 20) + 16,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Top Utility Bar */}
          <View style={styles.topRow}>
            <View style={styles.brandRow}>
              <View style={[styles.logoBox, { backgroundColor: colors.primary }]}>
                <Ionicons name="briefcase" size={18} color="#FFFFFF" />
              </View>
              <View>
                <Text style={[styles.brandName, { color: colors.text }]}>Become Vendor</Text>
                <Text style={[styles.brandTag, { color: colors.textMuted }]}>
                  Partner Command Center
                </Text>
              </View>
            </View>
            <View style={styles.utilActions}>
              <Pressable
                onPress={() => {
                  setHostDraft(serverHost ?? "");
                  setHostModalOpen(true);
                }}
                style={[
                  styles.utilBtn,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Ionicons name="server-outline" size={17} color={colors.textMuted} />
              </Pressable>
              <Pressable
                onPress={toggleTheme}
                style={[
                  styles.utilBtn,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Ionicons
                  name={isDark ? "sunny-outline" : "moon-outline"}
                  size={17}
                  color={isDark ? colors.warning : colors.textMuted}
                />
              </Pressable>
            </View>
          </View>

          {/* Hero Banner */}
          <View style={[styles.hero, { backgroundColor: colors.primary }]}>
            <View style={styles.heroBlob1} />
            <View style={styles.heroBlob2} />
            <View style={styles.heroBadge}>
              <Ionicons name="shield-checkmark" size={13} color="#FFFFFF" />
              <Text style={styles.heroBadgeText}>Firebase Secured Partner Auth</Text>
            </View>
            <Text style={styles.heroTitle}>Manage bookings, quotes & payouts in one place.</Text>
            <Text style={styles.heroSub}>
              Built for Caterers, Makeup Artists, Mehedi, Pandits & Photographers across Become
              Shaadi.
            </Text>
            <View style={styles.heroStats}>
              <View style={styles.heroStatItem}>
                <Ionicons name="chatbox-ellipses" size={14} color="#C7D2FE" />
                <Text style={styles.heroStatText}>OTP Verified</Text>
              </View>
              <View style={styles.heroStatItem}>
                <Ionicons name="wallet" size={14} color="#C7D2FE" />
                <Text style={styles.heroStatText}>Fast Payouts</Text>
              </View>
              <View style={styles.heroStatItem}>
                <Ionicons name="layers" size={14} color="#C7D2FE" />
                <Text style={styles.heroStatText}>Multi-Service</Text>
              </View>
            </View>
          </View>

          {/* Sign In Card */}
          <Card style={styles.formCard}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Partner Sign In</Text>
            <Text style={[styles.cardSub, { color: colors.textMuted }]}>
              Sign in with Firebase Phone OTP or switch to Quick Test Login.
            </Text>

            {/* Auth Method Tabs (matching web-vender LoginTabs) */}
            <View
              style={[
                styles.tabBar,
                { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
              ]}
            >
              {(
                [
                  { key: "firebase", label: "Phone OTP", icon: "phone-portrait-outline" as const },
                  { key: "test", label: "Quick Test", icon: "sparkles-outline" as const },
                ] as const
              ).map((item) => {
                const active = tab === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => {
                      setTab(item.key);
                      setErr(null);
                    }}
                    style={[
                      styles.tabBtn,
                      active
                        ? {
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                            borderWidth: 1,
                          }
                        : undefined,
                    ]}
                  >
                    <Ionicons
                      name={item.icon}
                      size={14}
                      color={active ? colors.primary : colors.textMuted}
                    />
                    <Text
                      style={[
                        styles.tabText,
                        { color: active ? colors.primary : colors.textMuted },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Service Vertical Chips */}
            <View style={{ marginTop: 14 }}>
              <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                Select Service Vertical
              </Text>
              <View style={styles.chipsWrap}>
                {LIVE_SERVICES.map((svc) => {
                  const active = svc.roleId === selectedRole;
                  return (
                    <Pressable
                      key={svc.key}
                      onPress={() => setSelectedRole(svc.roleId)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.primary : colors.surfaceAlt,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Ionicons
                        name={svc.icon}
                        size={14}
                        color={active ? "#FFFFFF" : colors.textMuted}
                      />
                      <Text
                        style={[
                          styles.chipText,
                          { color: active ? "#FFFFFF" : colors.text },
                        ]}
                      >
                        {svc.short}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {tab === "firebase" ? (
              <View style={{ gap: 12, marginTop: 16 }}>
                {/* Step Indicator Pills */}
                <View style={styles.stepRow}>
                  <View style={[styles.stepPill, { backgroundColor: colors.primary }]} />
                  <View
                    style={[
                      styles.stepPill,
                      {
                        backgroundColor: otpStep === "code" ? colors.primary : colors.borderStrong,
                      },
                    ]}
                  />
                </View>

                {!firebaseReady ? (
                  <NoticeBanner
                    type="warn"
                    text="Firebase keys missing in app-vendor/.env. Add EXPO_PUBLIC_FIREBASE_* values and restart Expo."
                  />
                ) : null}

                {otpStep === "phone" ? (
                  <>
                    <Input
                      label="Mobile Number (India +91)"
                      placeholder="98765 43210"
                      keyboardType="phone-pad"
                      maxLength={16}
                      icon="call-outline"
                      hint="New numbers are registered automatically after OTP verification."
                      value={otpPhone}
                      onChangeText={(val) => {
                        setOtpPhone(val);
                        if (err) setErr(null);
                      }}
                    />

                    {err ? (
                      <NoticeBanner type="err" text={err} onDismiss={() => setErr(null)} />
                    ) : null}

                    <Button
                      label="Send OTP"
                      onPress={handleSendOtp}
                      loading={loading}
                      disabled={!firebaseReady}
                      size="lg"
                      icon="arrow-forward"
                    />
                  </>
                ) : (
                  <>
                    <View style={styles.otpHeader}>
                      <Text style={[styles.sectionLabel, { color: colors.textMuted, marginBottom: 0 }]}>
                        Enter 6-digit OTP
                      </Text>
                      <Pressable
                        onPress={() => {
                          setOtpStep("phone");
                          setOtpCode("");
                          setOtpInfo(null);
                          setErr(null);
                          setVerificationId(null);
                          webConfirmRef.current = null;
                        }}
                      >
                        <Text style={[styles.changeNumText, { color: colors.primary }]}>
                          Change Number
                        </Text>
                      </Pressable>
                    </View>

                    <Input
                      placeholder="• • • • • •"
                      keyboardType="number-pad"
                      maxLength={6}
                      icon="keypad-outline"
                      inputStyle={styles.otpInputText}
                      value={otpCode}
                      onChangeText={(val) => {
                        setOtpCode(val.replace(/\D/g, "").slice(0, 6));
                        if (err) setErr(null);
                      }}
                    />

                    {otpInfo ? (
                      <Text style={[styles.infoText, { color: colors.success }]}>✓ {otpInfo}</Text>
                    ) : null}

                    {err ? (
                      <NoticeBanner type="err" text={err} onDismiss={() => setErr(null)} />
                    ) : null}

                    <Button
                      label="Verify & Sign In"
                      onPress={handleVerifyOtp}
                      loading={loading}
                      size="lg"
                      icon="checkmark-circle-outline"
                    />

                    <View style={styles.resendRow}>
                      {resendTimer > 0 ? (
                        <Text style={[styles.resendMuted, { color: colors.textSubtle }]}>
                          Resend OTP in <Text style={{ fontWeight: "700" }}>{resendTimer}s</Text>
                        </Text>
                      ) : (
                        <Pressable onPress={handleSendOtp} disabled={loading}>
                          <Text style={[styles.changeNumText, { color: colors.primary }]}>
                            Resend OTP
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  </>
                )}

                {/* Invisible reCAPTCHA mount target for Expo Web */}
                {Platform.OS === "web" ? <View nativeID={RECAPTCHA_ID} /> : null}
              </View>
            ) : (
              <View style={{ gap: 12, marginTop: 16 }}>
                <Input
                  label="Mobile Number"
                  placeholder="e.g. 9876543210"
                  keyboardType="phone-pad"
                  maxLength={12}
                  icon="call-outline"
                  value={testPhone}
                  onChangeText={setTestPhone}
                />

                <Pressable
                  onPress={() => setShowAdvanced((v) => !v)}
                  style={styles.advancedToggle}
                >
                  <Text style={[styles.advancedText, { color: colors.primary }]}>
                    {showAdvanced ? "Hide User ID option" : "Sign in with User ID instead"}
                  </Text>
                  <Ionicons
                    name={showAdvanced ? "chevron-up" : "chevron-down"}
                    size={14}
                    color={colors.primary}
                  />
                </Pressable>

                {showAdvanced ? (
                  <Input
                    label="Partner User ID (Optional)"
                    placeholder="UUID from auth-service"
                    autoCapitalize="none"
                    icon="key-outline"
                    value={testUserId}
                    onChangeText={setTestUserId}
                  />
                ) : null}

                {err ? <NoticeBanner type="err" text={err} onDismiss={() => setErr(null)} /> : null}

                <Button
                  label="Continue to Dashboard"
                  onPress={handleTestSignIn}
                  loading={loading}
                  size="lg"
                  icon="arrow-forward"
                  style={{ marginTop: 4 }}
                />
              </View>
            )}
          </Card>

          {/* Server Host Indicator */}
          <Pressable
            onPress={() => {
              setHostDraft(serverHost ?? "");
              setHostModalOpen(true);
            }}
            style={styles.hostNote}
          >
            <Ionicons name="wifi-outline" size={14} color={colors.textSubtle} />
            <Text style={[styles.hostNoteText, { color: colors.textSubtle }]}>
              Backend host:{" "}
              {serverHost ||
                (Platform.OS === "android" ? "10.0.2.2 (emulator)" : "127.0.0.1 (local)")}{" "}
              · Tap to configure
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Native Android/iOS Firebase Invisible reCAPTCHA Modal */}
      {Platform.OS !== "web" && captchaPhone ? (
        <PhoneCaptchaModal
          key={`${captchaPhone}-${captchaAttempt}`}
          phoneNumber={captchaPhone}
          onVerificationId={(vid) => {
            setCaptchaPhone(null);
            setVerificationId(vid);
            setOtpStep("code");
            setOtpCode("");
            setResendTimer(30);
            setOtpInfo(`OTP sent — check SMS messages on ${captchaPhone}.`);
          }}
          onError={(message) => {
            setCaptchaPhone(null);
            setErr(message);
          }}
          onClose={() => setCaptchaPhone(null)}
        />
      ) : null}

      {/* Server Host Modal */}
      <Modal
        visible={hostModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setHostModalOpen(false)}
      >
        <Pressable
          style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]}
          onPress={() => setHostModalOpen(false)}
        >
          <Pressable
            onPress={() => {}}
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.cardTitle, { color: colors.text }]}>Server Host IP</Text>
            <Text style={[styles.cardSub, { color: colors.textMuted, marginBottom: 14 }]}>
              Testing on a physical phone? Enter your laptop&apos;s Wi-Fi IP (e.g. 192.168.1.12). Leave
              empty for emulator/local default.
            </Text>
            <Input
              label="Host / LAN IP"
              placeholder="192.168.1.12"
              autoCapitalize="none"
              autoCorrect={false}
              icon="server-outline"
              value={hostDraft}
              onChangeText={setHostDraft}
            />
            <View style={styles.modalActions}>
              <Button
                label="Cancel"
                variant="secondary"
                onPress={() => setHostModalOpen(false)}
                style={{ flex: 1 }}
              />
              <Button label="Save Host" onPress={saveHost} style={{ flex: 1 }} />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.lg,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  logoBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  brandName: {
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  brandTag: {
    fontSize: 11,
    fontWeight: "500",
  },
  utilActions: {
    flexDirection: "row",
    gap: 8,
  },
  utilBtn: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  hero: {
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    overflow: "hidden",
    position: "relative",
    gap: 10,
  },
  heroBlob1: {
    position: "absolute",
    right: -30,
    top: -30,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "rgba(255,255,255,0.09)",
  },
  heroBlob2: {
    position: "absolute",
    left: -20,
    bottom: -40,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(255,255,255,0.07)",
  },
  heroBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    backgroundColor: "rgba(255,255,255,0.16)",
  },
  heroBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  heroTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "800",
    lineHeight: 28,
    letterSpacing: -0.4,
  },
  heroSub: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 12.5,
    lineHeight: 18,
  },
  heroStats: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 4,
  },
  heroStatItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  heroStatText: {
    color: "#E0E7FF",
    fontSize: 12,
    fontWeight: "600",
  },
  formCard: {
    padding: SPACING.xl,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  cardSub: {
    fontSize: 12.5,
    marginTop: 3,
    lineHeight: 18,
  },
  tabBar: {
    flexDirection: "row",
    marginTop: 14,
    padding: 4,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    borderRadius: RADIUS.sm,
  },
  tabText: {
    fontSize: 12.5,
    fontWeight: "700",
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 8,
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: "700",
  },
  stepRow: {
    flexDirection: "row",
    gap: 6,
  },
  stepPill: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  otpHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  changeNumText: {
    fontSize: 12.5,
    fontWeight: "700",
  },
  otpInputText: {
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: 8,
    textAlign: "center",
  },
  infoText: {
    fontSize: 12,
    fontWeight: "600",
  },
  resendRow: {
    alignItems: "center",
    paddingTop: 2,
  },
  resendMuted: {
    fontSize: 12,
  },
  advancedToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-start",
  },
  advancedText: {
    fontSize: 12.5,
    fontWeight: "600",
  },
  hostNote: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 6,
  },
  hostNoteText: {
    fontSize: 11.5,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: "center",
    padding: SPACING.xl,
  },
  modalCard: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.xl,
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
  },
});
