import React, { useCallback, useEffect, useRef, useState } from "react";
import { Modal, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useTheme } from "../../theme/ThemeProvider";
import { firebaseConfig } from "../../config/env";
import { buildCaptchaHtml, type CaptchaResult } from "../../lib/firebase";
import { RADIUS } from "../../theme/tokens";

type Props = {
  phoneNumber: string | null;
  onVerificationId: (verificationId: string) => void;
  onError: (message: string) => void;
  onClose: () => void;
};

/**
 * Native Android/iOS Firebase invisible reCAPTCHA modal using WebView.
 * On Web, LoginScreen uses native Firebase RecaptchaVerifier directly.
 */
export function PhoneCaptchaModal({ phoneNumber, onVerificationId, onError, onClose }: Props) {
  const { colors } = useTheme();
  const [finished, setFinished] = useState(false);
  const doneRef = useRef(false);

  const onVerificationIdRef = useRef(onVerificationId);
  const onErrorRef = useRef(onError);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onVerificationIdRef.current = onVerificationId;
    onErrorRef.current = onError;
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!phoneNumber || Platform.OS === "web") return;
    const timer = setTimeout(() => {
      if (!doneRef.current) {
        doneRef.current = true;
        onErrorRef.current("Verification timed out. Please try again.");
        onCloseRef.current();
      }
    }, 90_000);
    return () => clearTimeout(timer);
  }, [phoneNumber]);

  const handleMessage = useCallback((rawData: string) => {
    let parsed: CaptchaResult;
    try {
      parsed = JSON.parse(rawData) as CaptchaResult;
    } catch {
      return;
    }
    if (doneRef.current) return;
    doneRef.current = true;
    setFinished(true);
    onCloseRef.current();

    if (parsed.type === "verificationId") {
      onVerificationIdRef.current(parsed.verificationId);
    } else {
      onErrorRef.current(parsed.message);
    }
  }, []);

  if (Platform.OS === "web" || !phoneNumber || finished) return null;

  // Lazy require so Web bundle never breaks on react-native-webview native view
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { WebView } = require("react-native-webview") as typeof import("react-native-webview");

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={onClose}>
        <Pressable
          onPress={() => {}}
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.title, { color: colors.text }]}>Phone Verification</Text>
          <Text style={[styles.sub, { color: colors.textMuted }]}>
            Completing secure Firebase captcha verification…
          </Text>
          <View style={styles.webWrap}>
            <WebView
              key={phoneNumber}
              originWhitelist={["*"]}
              source={{
                html: buildCaptchaHtml({ ...firebaseConfig }, phoneNumber),
                baseUrl: `https://${firebaseConfig.authDomain}`,
              }}
              onMessage={(ev) => handleMessage(ev.nativeEvent.data)}
              javaScriptEnabled
              domStorageEnabled
              style={{ backgroundColor: "transparent" }}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 400,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: 20,
    gap: 6,
  },
  title: {
    fontSize: 17,
    fontWeight: "800",
  },
  sub: {
    fontSize: 12.5,
  },
  webWrap: {
    height: 160,
    marginTop: 8,
  },
});
