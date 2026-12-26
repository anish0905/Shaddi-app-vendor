import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../theme/ThemeProvider";
import { getServiceByKey, type VendorServiceKey } from "../config/services";
import {
  fetchMarriageVenueTypes,
  saveVendorProfile,
  updateCateringCapacity,
  updateMarriageCapacityPricing,
  type AdminCategoryItem,
  type VendorProfile,
} from "../lib/api";
import { Badge, Button, Card, Input, NoticeBanner } from "../components/ui";
import { RADIUS, SPACING } from "../theme/tokens";

export function ApplyProfileScreen({
  userId,
  activeService,
  profile,
  onSaved,
  onOpenCatalog,
  onOpenOrders,
}: {
  userId: string;
  activeService: VendorServiceKey;
  profile: VendorProfile | null;
  onSaved: () => void;
  onOpenCatalog: () => void;
  onOpenOrders: () => void;
}) {
  const { colors } = useTheme();
  const svc = getServiceByKey(activeService);

  const statusNum = Number(profile?.verificationStatus ?? 0);
  const isPending = statusNum === 1;
  const isVerified = statusNum === 2;
  const isRejected = statusNum === 3;

  // Match web-vender behavior: show status card by default for Pending (1) and Verified (2)
  const [showForm, setShowForm] = useState(!profile || isRejected);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [name, setName] = useState(profile?.name ?? "");
  const [mobile, setMobile] = useState(profile?.mobileNumber ?? "");
  const [email, setEmail] = useState(profile?.email ?? "");
  const [address, setAddress] = useState(profile?.address ?? "");
  const [city, setCity] = useState(profile?.city ?? "");
  const [stateVal, setStateVal] = useState(profile?.state ?? "");
  const [pinCode, setPinCode] = useState(profile?.pinCode ?? "");
  const [latitude, setLatitude] = useState(String(profile?.latitude ?? "28.6139"));
  const [longitude, setLongitude] = useState(String(profile?.longitude ?? "77.2090"));
  const [experienceYears, setExperienceYears] = useState(String(profile?.experienceYears ?? "2"));
  const [capacity, setCapacity] = useState(
    String(profile?.maxPeopleCapacity ?? profile?.maxPersonQuantity ?? (activeService === "halwae" ? "500" : "20")),
  );
  const [rangeKm, setRangeKm] = useState(String(profile?.orderRangeKm ?? "25"));
  const [minBudget, setMinBudget] = useState("2100");
  const [maxBudget, setMaxBudget] = useState("25000");
  const [venueTypes, setVenueTypes] = useState<AdminCategoryItem[]>([]);
  const [venueTypeId, setVenueTypeId] = useState(profile?.venueTypeId ?? "");
  const [minPrice, setMinPrice] = useState(String(profile?.minPrice ?? "50000"));
  const [maxPrice, setMaxPrice] = useState(String(profile?.maxPrice ?? "250000"));
  const [parkingCapacity, setParkingCapacity] = useState(String(profile?.parkingCapacity ?? "50"));
  const [roomsCount, setRoomsCount] = useState(String(profile?.roomsCount ?? "4"));
  const [locating, setLocating] = useState(false);
  const [profileImageUrl, setProfileImageUrl] = useState(profile?.profileImageUrl ?? "");
  const [pan, setPan] = useState(profile?.penCardNumber ?? "");
  const [panUrl, setPanUrl] = useState(profile?.penCardUrl ?? profile?.penCardImageUrl ?? "");
  const [aadhaar, setAadhaar] = useState(profile?.addharCard ?? "");
  const [aadhaarUrl, setAadhaarUrl] = useState(
    profile?.addharCardUrl ?? profile?.addharCardImageUrl ?? "",
  );
  const [fssai, setFssai] = useState(profile?.fssaiNumber ?? "");
  const [fssaiUrl, setFssaiUrl] = useState(profile?.fssaiLicenseUrl ?? "");
  const [gst, setGst] = useState(profile?.gstNumber ?? "");
  const [gstUrl, setGstUrl] = useState(profile?.gstCertificateUrl ?? "");
  const [bio, setBio] = useState(profile?.bio ?? "");

  const isMakeupOrMehedi = activeService === "makeup" || activeService === "mehedi";
  const isCatering = activeService === "halwae";
  const isMarriage = activeService === "marriage";
  const isPandit = activeService === "pandit";
  const isCamera = activeService === "camera";
  const needsKycUrls = isCatering || isMarriage || isMakeupOrMehedi || isCamera;

  useEffect(() => {
    if (!isMarriage) return;
    let cancelled = false;
    (async () => {
      const list = await fetchMarriageVenueTypes();
      if (cancelled) return;
      setVenueTypes(list);
      if (!venueTypeId && list[0]?.id) setVenueTypeId(list[0].id);
    })();
    return () => {
      cancelled = true;
    };
  }, [isMarriage, venueTypeId]);

  function handleUseLiveLocation() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setNotice({ type: "err", text: "Live GPS is not available on this device/browser." });
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
        setLocating(false);
        setNotice({ type: "ok", text: "Live GPS coordinates updated!" });
      },
      () => {
        setLocating(false);
        setNotice({ type: "err", text: "Could not read GPS location. Allow permission & retry." });
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function handleSubmit() {
    const missing: string[] = [];
    const latNum = Number(latitude);
    const lngNum = Number(longitude);
    const isHttpUrl = (val: string) => /^https?:\/\/.+/i.test(val.trim());

    if (!name.trim()) missing.push("Business / Partner Name");
    if (!city.trim()) missing.push("City");
    if (!isCamera && !address.trim()) missing.push("Street Address");

    if (!isCamera) {
      if (!Number.isFinite(latNum) || latNum < -90 || latNum > 90) missing.push("Valid Latitude (-90 to 90)");
      if (!Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180) missing.push("Valid Longitude (-180 to 180)");
    }

    if (isCatering || isMarriage || isMakeupOrMehedi) {
      if (!mobile.trim()) missing.push("Contact Phone");
      if (!email.trim()) missing.push("Email");
      if (!stateVal.trim()) missing.push("State");
      if (!pinCode.trim()) missing.push("PIN Code");
    }

    if (isMarriage && !venueTypeId.trim()) {
      missing.push("Venue Type (categoryType=12)");
    }

    if (needsKycUrls) {
      if (!pan.trim()) missing.push("PAN Card Number");
      if (!panUrl.trim() || !isHttpUrl(panUrl)) missing.push("PAN Card Image URL (https://...)");
      if (!aadhaarUrl.trim() || !isHttpUrl(aadhaarUrl)) missing.push("Aadhaar Card Image URL (https://...)");
    }

    if (isCamera && pan.trim() && !/^[A-Z]{5}[0-9]{4}[A-Z]$/i.test(pan.trim())) {
      missing.push("Valid PAN format (e.g. ABCDE1234F)");
    }

    if (isMakeupOrMehedi) {
      if (!aadhaar.trim()) missing.push("Aadhaar Number");
      if (!bio.trim()) missing.push("About / Bio");
      if (!profileImageUrl.trim() || !isHttpUrl(profileImageUrl)) {
        missing.push("Profile Image URL (https://...)");
      }
    }

    if (isPandit) {
      const minB = Number(minBudget);
      const maxB = Number(maxBudget);
      if (!Number.isFinite(minB) || minB < 0) missing.push("Min Budget");
      if (!Number.isFinite(maxB) || maxB < minB) missing.push("Max Budget (>= Min Budget)");
    }

    if (!profile && missing.length > 0) {
      setNotice({
        type: "err",
        text: `Please fill required fields: ${missing.join(", ")}.`,
      });
      return;
    }

    setBusy(true);
    setNotice(null);
    try {
      const payload: Record<string, unknown> = {
        name: name.trim(),
        city: city.trim(),
        ...(address.trim() ? { address: address.trim() } : {}),
        ...(Number.isFinite(latNum) ? { latitude: latNum } : {}),
        ...(Number.isFinite(lngNum) ? { longitude: lngNum } : {}),
        ...(mobile.trim() ? { mobileNumber: mobile.trim() } : {}),
        ...(email.trim() ? { email: email.trim() } : {}),
        ...(stateVal.trim() ? { state: stateVal.trim() } : {}),
        ...(pinCode.trim() ? { pinCode: pinCode.trim() } : {}),
        ...(bio.trim() ? { bio: bio.trim() } : {}),
        ...(pan.trim() ? { penCardNumber: pan.trim().toUpperCase() } : {}),
        ...(aadhaar.trim() ? { addharCard: aadhaar.trim() } : {}),
        ...(profileImageUrl.trim() ? { profileImageUrl: profileImageUrl.trim() } : {}),
      };

      if (isCatering) {
        payload.orderRangeKm = Number(rangeKm) || 25;
        payload.experienceYears = Number(experienceYears) || 0;
        payload.maxPeopleCapacity = Number(capacity) || 500;
        if (panUrl.trim()) payload.penCardUrl = panUrl.trim();
        if (aadhaarUrl.trim()) payload.addharCardUrl = aadhaarUrl.trim();
        if (fssai.trim()) payload.fssaiNumber = fssai.trim();
        if (fssaiUrl.trim()) payload.fssaiLicenseUrl = fssaiUrl.trim();
        if (gst.trim()) payload.gstNumber = gst.trim();
        if (gstUrl.trim()) payload.gstCertificateUrl = gstUrl.trim();
      } else if (isMarriage) {
        payload.venueTypeId = venueTypeId.trim();
        payload.orderRangeKm = Number(rangeKm) || 25;
        payload.experienceYears = Number(experienceYears) || 0;
        payload.maxPeopleCapacity = Number(capacity) || 500;
        payload.parkingCapacity = Number(parkingCapacity) || 0;
        payload.roomsCount = Number(roomsCount) || 0;
        payload.minPrice = Number(minPrice) || 0;
        payload.maxPrice = Number(maxPrice) || 0;
        if (panUrl.trim()) payload.penCardUrl = panUrl.trim();
        if (aadhaarUrl.trim()) payload.addharCardUrl = aadhaarUrl.trim();
        if (gst.trim()) payload.gstNumber = gst.trim();
        if (gstUrl.trim()) payload.gstCertificateUrl = gstUrl.trim();
      } else if (isMakeupOrMehedi) {
        payload.orderRangeKm = Number(rangeKm) || 25;
        payload.experienceYears = Number(experienceYears) || 0;
        payload.maxPersonQuantity = Number(capacity) || 20;
        if (panUrl.trim()) payload.penCardImageUrl = panUrl.trim();
        if (aadhaarUrl.trim()) payload.addharCardImageUrl = aadhaarUrl.trim();
      } else if (isPandit) {
        payload.orderRangeKm = Number(rangeKm) || 25;
        payload.experienceYears = Number(experienceYears) || 0;
        payload.minBudget = Number(minBudget) || 2100;
        payload.maxBudget = Number(maxBudget) || 25000;
        if (panUrl.trim()) payload.penCardUrl = panUrl.trim();
        if (aadhaarUrl.trim()) payload.addharCardUrl = aadhaarUrl.trim();
      } else if (isCamera) {
        if (panUrl.trim()) payload.penCardUrl = panUrl.trim();
        if (aadhaarUrl.trim()) payload.addharCardUrl = aadhaarUrl.trim();
        if (gst.trim()) payload.GSTCertificate = gst.trim().toUpperCase();
        if (gstUrl.trim()) payload.GSTCertificateUrl = gstUrl.trim();
      } else {
        payload.maxPersonQuantity = Number(capacity) || undefined;
      }

      await saveVendorProfile(activeService, userId, Boolean(profile), payload);
      setNotice({
        type: "ok",
        text: profile
          ? "Profile updated successfully."
          : "Application submitted! Admin verification will unlock all partner tools.",
      });
      setShowForm(false);
      onSaved();
    } catch (e) {
      setNotice({ type: "err", text: e instanceof Error ? e.message : "Could not save profile." });
    } finally {
      setBusy(false);
    }
  }

  async function handleQuickCapacity() {
    if (!profile || (!isCatering && !isMarriage)) return;
    const cap = Number(capacity);
    if (!Number.isFinite(cap) || cap <= 0) {
      setNotice({ type: "err", text: "Enter a valid max guest capacity." });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      if (isMarriage) {
        await updateMarriageCapacityPricing(profile.id, {
          maxPeopleCapacity: cap,
          parkingCapacity: Number(parkingCapacity) || 0,
          roomsCount: Number(roomsCount) || 0,
          minPrice: Number(minPrice) || 0,
          maxPrice: Number(maxPrice) || 0,
        });
      } else {
        await updateCateringCapacity(profile.id, cap);
      }
      setNotice({ type: "ok", text: `Capacity & specs updated (${cap} guests).` });
      onSaved();
    } catch (e) {
      setNotice({ type: "err", text: e instanceof Error ? e.message : "Failed to update capacity." });
    } finally {
      setBusy(false);
    }
  }

  // Status card view for Pending (1) and Verified (2)
  if (profile && !showForm && (isPending || isVerified)) {
    const kycDocs = [
      { label: "PAN Card", present: Boolean(profile.penCardNumber || profile.penCardUrl || profile.penCardImageUrl) },
      { label: "Aadhaar Card", present: Boolean(profile.addharCard || profile.addharCardUrl || profile.addharCardImageUrl) },
      ...(activeService === "halwae"
        ? [{ label: "FSSAI License", present: Boolean(profile.fssaiNumber || profile.fssaiLicenseUrl) }]
        : []),
      { label: "GST Certificate", present: Boolean(profile.gstNumber || profile.gstCertificateUrl) },
    ];

    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.bg }}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {notice ? (
          <NoticeBanner type={notice.type} text={notice.text} onDismiss={() => setNotice(null)} />
        ) : null}

        <Card
          accentColor={isVerified ? colors.success : colors.warning}
          style={styles.statusHero}
        >
          <View
            style={[
              styles.statusIcon,
              { backgroundColor: isVerified ? colors.successSoft : colors.warningSoft },
            ]}
          >
            <Ionicons
              name={isVerified ? "shield-checkmark" : "hourglass-outline"}
              size={30}
              color={isVerified ? colors.success : colors.warning}
            />
          </View>
          <Badge
            label={isVerified ? "Verified & Approved" : "Verification Pending"}
            tone={isVerified ? "success" : "warning"}
          />
          <Text style={[styles.statusTitle, { color: colors.text }]}>{profile.name}</Text>
          <Text style={[styles.statusSub, { color: colors.textMuted }]}>
            {isVerified
              ? `Your ${svc.label} partner profile is live and ready to accept bookings.`
              : `Your ${svc.label} application is under admin review. Once approved, all booking tools unlock automatically.`}
          </Text>
        </Card>

        {/* Summary Grid */}
        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Business Summary</Text>
          <View style={styles.infoGrid}>
            <InfoCell label="Service" value={svc.short} />
            <InfoCell label="City" value={profile.city || "—"} />
            <InfoCell label="Range" value={`${profile.orderRangeKm ?? 25} km`} />
            <InfoCell
              label="Capacity"
              value={String(profile.maxPeopleCapacity ?? profile.maxPersonQuantity ?? "—")}
            />
          </View>
          {profile.address ? (
            <Text style={[styles.addrLine, { color: colors.textMuted }]}>
              {profile.address}
              {profile.state ? `, ${profile.state}` : ""}
              {profile.pinCode ? ` - ${profile.pinCode}` : ""}
            </Text>
          ) : null}
        </Card>

        {/* KYC Docs Status */}
        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Document Checklist</Text>
          <View style={styles.docGrid}>
            {kycDocs.map((d) => (
              <View
                key={d.label}
                style={[
                  styles.docChip,
                  {
                    backgroundColor: d.present ? colors.successSoft : colors.surfaceAlt,
                    borderColor: d.present ? colors.success : colors.border,
                  },
                ]}
              >
                <Ionicons
                  name={d.present ? "checkmark-circle" : "ellipse-outline"}
                  size={15}
                  color={d.present ? colors.success : colors.textSubtle}
                />
                <Text
                  style={[
                    styles.docText,
                    { color: d.present ? colors.text : colors.textMuted },
                  ]}
                >
                  {d.label}
                </Text>
              </View>
            ))}
          </View>
        </Card>

        {activeService === "halwae" && isVerified ? (
          <Card style={styles.card}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Quick Capacity Update</Text>
            <View style={styles.inlineRow}>
              <Input
                placeholder="Max guests"
                keyboardType="number-pad"
                value={capacity}
                onChangeText={setCapacity}
                style={{ flex: 1 }}
              />
              <Button
                label="Update"
                size="sm"
                loading={busy}
                onPress={handleQuickCapacity}
              />
            </View>
          </Card>
        ) : null}

        <View style={{ gap: 10 }}>
          {isVerified ? (
            <View style={styles.btnRow}>
              <Button
                label="Menus & Timing"
                variant="secondary"
                icon="pricetags-outline"
                onPress={onOpenCatalog}
                style={{ flex: 1 }}
              />
              <Button
                label="View Orders"
                icon="receipt-outline"
                onPress={onOpenOrders}
                style={{ flex: 1 }}
              />
            </View>
          ) : null}
          <Button
            label={isVerified ? "Edit Profile / KYC" : "View / Edit Application Form"}
            variant="secondary"
            icon="create-outline"
            onPress={() => setShowForm(true)}
          />
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={styles.scroll}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {profile && (isPending || isVerified) ? (
        <Button
          label="Back to Status Card"
          variant="ghost"
          icon="arrow-back"
          onPress={() => setShowForm(false)}
          style={{ alignSelf: "flex-start" }}
        />
      ) : null}

      {isRejected ? (
        <NoticeBanner
          type="err"
          text={`Application rejected: ${profile?.rejectionReason || "Please update details and resubmit."}`}
        />
      ) : null}

      {notice ? (
        <NoticeBanner type={notice.type} text={notice.text} onDismiss={() => setNotice(null)} />
      ) : null}

      <Card style={styles.card}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {profile ? "Update Partner Profile" : `${svc.label} Onboarding`}
        </Text>
        <Text style={[styles.sectionSub, { color: colors.textMuted }]}>
          Provide accurate business and KYC details for faster admin approval.
        </Text>
        <View style={{ gap: 12, marginTop: 6 }}>
          <Input label="Business / Partner Name *" value={name} onChangeText={setName} />
          <Input label="Contact Phone *" keyboardType="phone-pad" value={mobile} onChangeText={setMobile} />
          <Input
            label={isCatering || isMakeupOrMehedi ? "Email *" : "Email"}
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />
          <Input label="Street Address *" value={address} onChangeText={setAddress} />
          <View style={styles.btnRow}>
            <Input label="City *" value={city} onChangeText={setCity} style={{ flex: 1 }} />
            <Input
              label={isCatering || isMakeupOrMehedi ? "State *" : "State"}
              value={stateVal}
              onChangeText={setStateVal}
              style={{ flex: 1 }}
            />
          </View>
          <View style={styles.btnRow}>
            <Input
              label={isCatering || isMakeupOrMehedi ? "PIN Code *" : "PIN Code"}
              keyboardType="number-pad"
              value={pinCode}
              onChangeText={setPinCode}
              style={{ flex: 1 }}
            />
            <Input label="Service Range (km)" keyboardType="number-pad" value={rangeKm} onChangeText={setRangeKm} style={{ flex: 1 }} />
          </View>
          <View style={styles.btnRow}>
            <Input
              label="Latitude *"
              keyboardType="numeric"
              value={latitude}
              onChangeText={setLatitude}
              style={{ flex: 1 }}
            />
            <Input
              label="Longitude *"
              keyboardType="numeric"
              value={longitude}
              onChangeText={setLongitude}
              style={{ flex: 1 }}
            />
          </View>
          <View style={styles.btnRow}>
            <Input
              label={isCatering ? "Max Guest Capacity *" : "Team / Capacity *"}
              keyboardType="number-pad"
              value={capacity}
              onChangeText={setCapacity}
              style={{ flex: 1 }}
            />
            <Input
              label="Experience (Years) *"
              keyboardType="number-pad"
              value={experienceYears}
              onChangeText={setExperienceYears}
              style={{ flex: 1 }}
            />
          </View>
          {isPandit ? (
            <View style={styles.btnRow}>
              <Input
                label="Min Budget (₹) *"
                keyboardType="number-pad"
                value={minBudget}
                onChangeText={setMinBudget}
                style={{ flex: 1 }}
              />
              <Input
                label="Max Budget (₹) *"
                keyboardType="number-pad"
                value={maxBudget}
                onChangeText={setMaxBudget}
                style={{ flex: 1 }}
              />
            </View>
          ) : null}
          {isMarriage ? (
            <View style={{ gap: 10 }}>
              <Text style={[styles.sectionSub, { color: colors.textMuted, marginBottom: 0 }]}>
                Venue Type (admin categoryType=12) *
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {venueTypes.length === 0 ? (
                  <Text style={{ fontSize: 12, color: colors.warning }}>
                    No venue types found under type=12. Add them in web-admin first or paste UUID below.
                  </Text>
                ) : (
                  venueTypes.map((vt) => (
                    <Button
                      key={vt.id}
                      label={vt.name}
                      size="sm"
                      variant={venueTypeId === vt.id ? "primary" : "secondary"}
                      onPress={() => setVenueTypeId(vt.id)}
                    />
                  ))
                )}
              </View>
              <Input
                label="Venue Type ID"
                placeholder="UUID from admin categoryType=12"
                value={venueTypeId}
                onChangeText={setVenueTypeId}
              />
              <View style={{ flexDirection: "row", gap: 10 }}>
                <Input
                  label="Min Price (₹)"
                  keyboardType="number-pad"
                  value={minPrice}
                  onChangeText={setMinPrice}
                  style={{ flex: 1 }}
                />
                <Input
                  label="Max Price (₹)"
                  keyboardType="number-pad"
                  value={maxPrice}
                  onChangeText={setMaxPrice}
                  style={{ flex: 1 }}
                />
              </View>
              <View style={{ flexDirection: "row", gap: 10 }}>
                <Input
                  label="Parking Slots"
                  keyboardType="number-pad"
                  value={parkingCapacity}
                  onChangeText={setParkingCapacity}
                  style={{ flex: 1 }}
                />
                <Input
                  label="Rooms Count"
                  keyboardType="number-pad"
                  value={roomsCount}
                  onChangeText={setRoomsCount}
                  style={{ flex: 1 }}
                />
              </View>
              <Button
                label={locating ? "Fetching GPS..." : "📍 Use Live Location"}
                variant="secondary"
                size="sm"
                loading={locating}
                onPress={handleUseLiveLocation}
              />
            </View>
          ) : null}
          <Input
            label={isMakeupOrMehedi ? "Profile Photo URL (https://...) *" : "Profile Photo URL (Optional)"}
            placeholder="https://example.com/profile.jpg"
            autoCapitalize="none"
            value={profileImageUrl}
            onChangeText={setProfileImageUrl}
          />
          <Input
            label={isMakeupOrMehedi ? "About / Bio *" : "About / Experience"}
            multiline
            value={bio}
            onChangeText={setBio}
          />
        </View>
      </Card>

      <Card style={styles.card}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>KYC Numbers & Document URLs</Text>
        <Text style={[styles.sectionSub, { color: colors.textMuted }]}>
          Paste valid http:// or https:// URLs for required KYC document photos.
        </Text>
        <View style={{ gap: 12 }}>
          <Input
            label={needsKycUrls ? "PAN Card Number *" : "PAN Card Number"}
            placeholder="ABCDE1234F"
            autoCapitalize="characters"
            value={pan}
            onChangeText={setPan}
          />
          <Input
            label={needsKycUrls ? "PAN Card Image URL *" : "PAN Card Image URL"}
            placeholder="https://placehold.co/600x400/png?text=PAN+Card"
            autoCapitalize="none"
            value={panUrl}
            onChangeText={setPanUrl}
          />
          <Input
            label={isMakeupOrMehedi ? "Aadhaar Number *" : "Aadhaar Number (12 digits)"}
            keyboardType="number-pad"
            value={aadhaar}
            onChangeText={setAadhaar}
          />
          <Input
            label={needsKycUrls ? "Aadhaar Card Image URL *" : "Aadhaar Card Image URL"}
            placeholder="https://placehold.co/600x400/png?text=Aadhaar+Card"
            autoCapitalize="none"
            value={aadhaarUrl}
            onChangeText={setAadhaarUrl}
          />
          {isCatering ? (
            <>
              <Input label="FSSAI License Number (Optional)" value={fssai} onChangeText={setFssai} />
              <Input
                label="FSSAI License URL (Optional)"
                placeholder="https://placehold.co/600x400/png?text=FSSAI+License"
                autoCapitalize="none"
                value={fssaiUrl}
                onChangeText={setFssaiUrl}
              />
            </>
          ) : null}
          <Input label="GST Number (Optional)" autoCapitalize="characters" value={gst} onChangeText={setGst} />
          {isCatering || isCamera ? (
            <Input
              label="GST Certificate URL (Optional)"
              placeholder="https://placehold.co/600x400/png?text=GST+Certificate"
              autoCapitalize="none"
              value={gstUrl}
              onChangeText={setGstUrl}
            />
          ) : null}
        </View>
      </Card>

      <Button
        label={profile ? "Save Profile Changes" : "Submit Application"}
        icon="checkmark-circle-outline"
        size="lg"
        loading={busy}
        onPress={handleSubmit}
      />
    </ScrollView>
  );
}

function InfoCell({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.infoCell,
        { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
      ]}
    >
      <Text style={[styles.infoLabel, { color: colors.textSubtle }]}>{label}</Text>
      <Text style={[styles.infoVal, { color: colors.text }]} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: {
    padding: SPACING.lg,
    gap: SPACING.md,
    paddingBottom: 32,
  },
  statusHero: {
    alignItems: "center",
    padding: SPACING.xl,
    gap: 10,
  },
  statusIcon: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: "center",
    justifyContent: "center",
  },
  statusTitle: {
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
    letterSpacing: -0.3,
  },
  statusSub: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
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
  infoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  infoCell: {
    width: "48%",
    flexGrow: 1,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: 11,
    gap: 2,
  },
  infoLabel: {
    fontSize: 10.5,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  infoVal: {
    fontSize: 14,
    fontWeight: "800",
  },
  addrLine: {
    fontSize: 12.5,
    marginTop: 4,
  },
  docGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  docChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  docText: {
    fontSize: 12.5,
    fontWeight: "600",
  },
  inlineRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  btnRow: {
    flexDirection: "row",
    gap: 10,
  },
});
