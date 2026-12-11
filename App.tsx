import React, { useEffect, useMemo, useRef, useState } from "react";
import { Image, Alert, Modal, Animated, Easing } from "react-native";
import * as ImagePicker from "expo-image-picker";
import AuthScreen from "./components/AuthScreen";
import StudioWorkspace from "./components/StudioWorkspace";
import AdminWorkspace from "./components/AdminWorkspace";
import PremiumScreen from "./components/PremiumScreen";
import { HeroMascot } from "./components/HimeArtwork";
import SettingsScreen from "./components/SettingsScreen";
import ReportAccountModal from "./components/ReportAccountModal";
import { supabase } from "./lib/supabase";
import { SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import PremiumIcon from "./components/PremiumIcon";
import HimeMonogram from "./components/HimeMonogram";
import HimeIntelligenceScreen from "./components/HimeIntelligenceScreen";
import HimeServicesScreen from "./components/HimeServicesScreen";

type Role = "client" | "master";
type Tab = "home" | "masters" | "profile" | "workspace" | "settings" | "admin" | "premium" | "intelligence" | "services";
type Post = { id: string | number; uri: string; kind: string; caption: string };
type Price = { id: number; title: string; amount: string };
type BookingService = { id: string; title: string; price: string; duration_minutes: number };
type City = { id: number; name: string; region: string | null };
type Master = { user_id: string; name: string; city: string; bio: string; avatar_path: string | null; rating: string; reviews: string; work: string; promoted?: boolean; promotionPlan?: string };

const burgundy = "#7A263F";
const ink = "#F5EDF0";
const muted = "#A89AA0";
const paper = "#090709";

const masters: Master[] = [];

function Button({ title, onPress, secondary = false }: { title: string; onPress: () => void; secondary?: boolean }) {
  return <TouchableOpacity onPress={onPress} style={[styles.button, secondary && styles.buttonSecondary]}><Text style={[styles.buttonText, secondary && styles.buttonTextSecondary]}>{title}</Text></TouchableOpacity>;
}
function SectionTitle({ title, action }: { title: string; action?: string }) {
  return <View style={styles.sectionHead}><Text style={styles.sectionTitle}>{title}</Text>{action ? <Text style={styles.action}>{action}</Text> : null}</View>;
}
function PhotoPlaceholder() {
  return <View style={styles.photo}><Text style={styles.photoPlus}>＋</Text><Text style={styles.photoHint}>Фото мастера</Text></View>;
}

export default function App() {
  const [role, setRole] = useState<Role | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [tab, setTab] = useState<Tab>("home");
  const screenOpacity = useRef(new Animated.Value(1)).current;
  const screenTranslate = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    screenOpacity.setValue(0);
    screenTranslate.setValue(10);
    Animated.parallel([
      Animated.timing(screenOpacity, { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(screenTranslate, { toValue: 0, duration: 360, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, [tab, screenOpacity, screenTranslate]);
  const [city, setCity] = useState("Ногинск");
  const [cityId, setCityId] = useState<number | null>(null);
  const [cities, setCities] = useState<City[]>([]);
  const [cityPickerVisible, setCityPickerVisible] = useState(false);
  const [citySearch, setCitySearch] = useState("");
  const [masters, setMasters] = useState<Master[]>([]);
  const [selectedMaster, setSelectedMaster] = useState<Master | null>(null);
  const [reportVisible, setReportVisible] = useState(false);
  const [masterReviews, setMasterReviews] = useState<any[]>([]);
  const [bookingServices, setBookingServices] = useState<BookingService[]>([]);
  const [selectedBookingService, setSelectedBookingService] = useState<BookingService | null>(null);
  const [bookingDays, setBookingDays] = useState<{date:string;label:string;slots:{label:string;iso:string}[]}[]>([]);
  const [selectedBookingSlot, setSelectedBookingSlot] = useState("");
  const [bookingNote, setBookingNote] = useState("");
  const [waitlistDate, setWaitlistDate] = useState("");
  const [waitlistFrom, setWaitlistFrom] = useState("");
  const [waitlistTo, setWaitlistTo] = useState("");
  const [waitlistNote, setWaitlistNote] = useState("");
  const [masterCity, setMasterCity] = useState("Екатеринбург");
  const [masterName, setMasterName] = useState("");
  const [profileName, setProfileName] = useState("");
  const [masterBio, setMasterBio] = useState("");
  const [masterPhoto, setMasterPhoto] = useState<string | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [selectedPortfolioPost, setSelectedPortfolioPost] = useState<Post | null>(null);
  const [postCaption, setPostCaption] = useState("");
  const [prices, setPrices] = useState<Price[]>([{id:1,title:"Маникюр с покрытием",amount:"2000"},{id:2,title:"Укрепление",amount:"500"},{id:3,title:"Дизайн",amount:"от 100"}]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("Все");
  const [saved, setSaved] = useState<string[]>([]);
  useEffect(() => {
    let active = true;
    const loadDirectory = async () => {
      const { data: cityRows } = await supabase.from("cities").select("id,name,region").order("name");
      if (active) setCities((cityRows || []) as City[]);
      const { data: masterRows } = await supabase.from("master_profiles").select("user_id,display_name,bio,avatar_path,show_city").eq("is_visible", true);
      if (!masterRows?.length || !active) { if (active) setMasters([]); return; }
      const ids = masterRows.map(m => m.user_id);
      const today = new Date().toISOString().slice(0,10);
      const [{ data: profiles }, { data: services }, { data: reviews }, { data: promotions }] = await Promise.all([
        supabase.from("profiles").select("user_id,city_id").in("user_id", ids),
        supabase.from("master_services").select("master_id,title").in("master_id", ids).eq("is_active", true),
        supabase.from("reviews").select("master_id,rating").in("master_id", ids),
        supabase.from("master_promotions").select("master_id,plan").in("master_id", ids).eq("status", "active").lte("starts_on", today).gte("ends_on", today),
      ]);
      const cityIds = [...new Set((profiles || []).map(p => p.city_id).filter(Boolean))];
      const { data: cityLookup } = cityIds.length ? await supabase.from("cities").select("id,name").in("id", cityIds) : { data: [] as any[] };
      const cityMap = new Map((cityLookup || []).map(x => [x.id, x.name]));
      const profileMap = new Map((profiles || []).map(p => [p.user_id, p]));
      const serviceMap = new Map<string,string[]>();
      (services || []).forEach(s => serviceMap.set(s.master_id,[...(serviceMap.get(s.master_id)||[]),s.title]));
      const reviewMap = new Map<string,number[]>();
      (reviews || []).forEach(r => reviewMap.set(r.master_id,[...(reviewMap.get(r.master_id)||[]),r.rating]));
      const promotionMap = new Map<string,string>();
      (promotions || []).forEach(p => promotionMap.set(p.master_id,p.plan));
      const mapped: Master[] = masterRows.map(m => {
        const ratings = reviewMap.get(m.user_id) || [];
        return { user_id:m.user_id, name:m.display_name || "Мастер HIME", city:m.show_city === false ? "Город скрыт" : (cityMap.get(profileMap.get(m.user_id)?.city_id) || ""), bio:m.bio || "", avatar_path:m.avatar_path, rating:ratings.length ? (ratings.reduce((a,b)=>a+b,0)/ratings.length).toFixed(1) : "—", reviews:ratings.length ? ratings.length+" отзывов" : "Пока без отзывов", work:(serviceMap.get(m.user_id)||[]).join(" · ") || "Услуги уточняются", promoted:promotionMap.has(m.user_id), promotionPlan:promotionMap.get(m.user_id) };
      });
      if (active) setMasters(mapped);
    };
    void loadDirectory();
    return () => { active = false; };
  }, []);


  const filteredMasters = useMemo(() => masters.filter(m => (m.city === "Город скрыт" || m.city.trim().toLowerCase() === city.trim().toLowerCase()) && (m.name.toLowerCase().includes(query.toLowerCase()) || m.work.toLowerCase().includes(query.toLowerCase()))).sort((a,b)=>Number(!!b.promoted)-Number(!!a.promoted) || Number(b.promotionPlan === "top")-Number(a.promotionPlan === "top")), [query, city, masters]);
  useEffect(() => {
    let active = true;
    const loadSaved = async () => {
      if (role !== "client" || !signedIn) { setSaved([]); return; }
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;
      const { data, error } = await supabase.from("favorite_masters").select("master_id").eq("client_id", auth.user.id);
      if (!error && active) setSaved((data || []).map(row => row.master_id));
    };
    void loadSaved();
    return () => { active = false; };
  }, [role, signedIn]);

  const toggleSaved = async (masterId: string) => {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { Alert.alert("Нужен вход", "Войди в аккаунт, чтобы сохранять мастеров."); return; }
    const alreadySaved = saved.includes(masterId);
    const result = alreadySaved
      ? await supabase.from("favorite_masters").delete().eq("client_id", auth.user.id).eq("master_id", masterId)
      : await supabase.from("favorite_masters").insert({ client_id: auth.user.id, master_id: masterId });
    if (result.error) { Alert.alert("Не удалось обновить избранное", result.error.message); return; }
    setSaved(old => alreadySaved ? old.filter(id => id !== masterId) : [...old, masterId]);
  };
  const openMaster = async (master: Master) => {
    setSelectedMaster(master);
    setMasterReviews([]);
    setBookingServices([]);
    setSelectedBookingService(null);
    const [{ data: reviews }, { data: services, error: servicesError }] = await Promise.all([
      supabase.from("reviews").select("id,rating,body,photo_path,created_at").eq("master_id", master.user_id).order("created_at", { ascending: false }),
      supabase.from("master_services").select("id,title,price,duration_minutes").eq("master_id", master.user_id).eq("is_active", true).order("position"),
    ]);
    setMasterReviews(reviews || []);
    if (servicesError) Alert.alert("Не удалось загрузить услуги", servicesError.message);
    else setBookingServices((services || []).map(s => ({...s,duration_minutes:s.duration_minutes || 60})));
  };
  const joinWaitlist = async () => {
    if (!selectedMaster) return;
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return Alert.alert("Нужен вход", "Войди в аккаунт, чтобы попасть в лист ожидания.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(waitlistDate)) return Alert.alert("Укажи дату", "Используй формат ГГГГ-ММ-ДД.");
    if ((waitlistFrom && !/^([01]\d|2[0-3]):[0-5]\d$/.test(waitlistFrom)) || (waitlistTo && !/^([01]\d|2[0-3]):[0-5]\d$/.test(waitlistTo)) || (waitlistFrom && waitlistTo && waitlistFrom >= waitlistTo)) return Alert.alert("Проверь время", "Укажи интервал в формате ЧЧ:ММ.");
    const { error } = await supabase.from("master_waitlist").insert({ client_id: auth.user.id, master_id: selectedMaster.user_id, service_id: selectedBookingService?.id || null, desired_date: waitlistDate, preferred_from: waitlistFrom || null, preferred_to: waitlistTo || null, client_note: waitlistNote.trim() });
    if (error) Alert.alert("Не удалось добавить в лист ожидания", error.message);
    else { setWaitlistDate(""); setWaitlistFrom(""); setWaitlistTo(""); setWaitlistNote(""); Alert.alert("Ты в листе ожидания", "Если на выбранную дату освободится подходящее время, придёт уведомление."); }
  };

  useEffect(() => {
    let active = true;
    const loadAvailableSlots = async () => {
      if (!selectedMaster || !selectedBookingService) { setBookingDays([]); setSelectedBookingSlot(""); return; }
      setBookingDays([]); setSelectedBookingSlot("");
      const start = new Date(); start.setHours(0,0,0,0);
      const end = new Date(start); end.setDate(end.getDate()+14);
      const dateKey=(d:Date)=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
      const dateKeys = Array.from({length:14},(_,i)=>{ const d=new Date(start); d.setDate(d.getDate()+i); return d; });
      const from=start.toISOString(); const to=end.toISOString();
      const [{data:hours},{data:breaks},{data:exceptions},{data:bookings}] = await Promise.all([
        supabase.from("master_working_hours").select("weekday,is_working,starts_at,ends_at").eq("master_id",selectedMaster.user_id),
        supabase.from("master_breaks").select("weekday,starts_at,ends_at").eq("master_id",selectedMaster.user_id),
        supabase.from("master_schedule_exceptions").select("exception_date,is_day_off,starts_at,ends_at").eq("master_id",selectedMaster.user_id).gte("exception_date",dateKey(start)).lt("exception_date",dateKey(end)),
        supabase.from("bookings").select("starts_at,ends_at,status").eq("master_id",selectedMaster.user_id).in("status",["pending","confirmed"]).gte("starts_at",from).lt("starts_at",to),
      ]);
      if (!active) return;
      const days=dateKeys.map(day=>{
        const key=dateKey(day);
        const weekday=day.getDay(); const exception=(exceptions||[]).find(x=>x.exception_date===key);
        const regular=(hours||[]).find(x=>x.weekday===weekday);
        const working=exception ? !exception.is_day_off : !!regular?.is_working;
        const startTime=exception?.starts_at || regular?.starts_at; const endTime=exception?.ends_at || regular?.ends_at;
        const slots:{label:string;iso:string}[]=[];
        if (working && startTime && endTime) {
          const [sh,sm]=String(startTime).slice(0,5).split(":").map(Number); const [eh,em]=String(endTime).slice(0,5).split(":").map(Number);
          const fromMinute=sh*60+sm; const untilMinute=eh*60+em;
          for(let minute=fromMinute;minute+selectedBookingService.duration_minutes<=untilMinute;minute+=30){
            const slotStart=new Date(day); slotStart.setHours(Math.floor(minute/60),minute%60,0,0);
            const slotEnd=new Date(slotStart.getTime()+selectedBookingService.duration_minutes*60000);
            if(slotStart.getTime()<=Date.now()) continue;
            const hasBreak=(breaks||[]).some(b=>b.weekday===weekday && minute < (Number(String(b.ends_at).slice(0,2))*60+Number(String(b.ends_at).slice(3,5))) && minute+selectedBookingService.duration_minutes > (Number(String(b.starts_at).slice(0,2))*60+Number(String(b.starts_at).slice(3,5))));
            const hasBooking=(bookings||[]).some(b=>{const bs=new Date(b.starts_at).getTime();const be=b.ends_at?new Date(b.ends_at).getTime():bs+60*60000;return slotStart.getTime()<be && slotEnd.getTime()>bs;});
            if(!hasBreak && !hasBooking) slots.push({label:slotStart.toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"}),iso:slotStart.toISOString()});
          }
        }
        return {date:key,label:day.toLocaleDateString("ru-RU",{weekday:"short",day:"numeric",month:"short"}),slots};
      });
      setBookingDays(days.filter(d=>d.slots.length));
    };
    void loadAvailableSlots();
    return ()=>{active=false;};
  },[selectedMaster,selectedBookingService]);

  const createBooking = async () => {
    if (!selectedMaster) return;
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { Alert.alert("Нужен вход", "Войди в аккаунт, чтобы записаться."); return; }
    if (!selectedBookingService) { Alert.alert("Выбери услугу", "Сначала выбери услугу мастера."); return; }
    if (!selectedBookingSlot || new Date(selectedBookingSlot).getTime() <= Date.now()) { Alert.alert("Выбери время", "Сначала выбери свободный интервал в календаре мастера."); return; }
    const { error } = await supabase.from("bookings").insert({ client_id: auth.user.id, master_id: selectedMaster.user_id, service_id: selectedBookingService.id, starts_at: selectedBookingSlot, ends_at: new Date(new Date(selectedBookingSlot).getTime()+selectedBookingService.duration_minutes*60000).toISOString(), status: "pending", client_note: bookingNote.trim() || null });
    if (error) Alert.alert(error.code === "23P01" ? "Это время уже занято" : "Не удалось отправить заявку", error.code === "23P01" ? "Выбери другой свободный интервал." : error.message);
    else { setSelectedBookingSlot(""); setSelectedBookingService(null); setBookingNote(""); setSelectedMaster(null); Alert.alert("Заявка отправлена", "Мастер сможет подтвердить или отклонить запись в своём кабинете."); }
  };

  useEffect(() => {
    let alive = true;
    const restore = async () => {
      const { data } = await supabase.auth.getSession();
      if (!alive) return;
      if (data.session) {
        setSignedIn(true);
        const [{ data: profile }, { data: adminMembership }] = await Promise.all([
          supabase.from("profiles").select("role, full_name, city_id").eq("user_id", data.session.user.id).maybeSingle(),
          supabase.from("hime_admins").select("user_id").eq("user_id", data.session.user.id).maybeSingle(),
        ]);
        if (alive) setIsAdmin(!!adminMembership);
        if (alive && (profile?.role === "client" || profile?.role === "master")) setRole(profile.role);
        if (alive && profile?.full_name) { setProfileName(profile.full_name); setMasterName(profile.full_name); }
        if (alive && profile?.city_id) setCityId(profile.city_id);
      }
      if (alive) setAuthReady(true);
    };
    void restore();
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      // Keep this callback synchronous. Calling Supabase methods from inside
      // onAuthStateChange can deadlock the auth lock and leave sign-in spinning.
      if (event !== "PASSWORD_RECOVERY") setSignedIn(!!session);
      if (!session) { setRole(null); setIsAdmin(false); setProfileName(""); }
      else if (event === "SIGNED_IN") {
        // Defer profile/admin requests until the auth callback has returned.
        setTimeout(() => {
          void (async () => {
            const [{ data: adminMembership }, { data: profile }] = await Promise.all([
              supabase.from("hime_admins").select("user_id").eq("user_id", session.user.id).maybeSingle(),
              supabase.from("profiles").select("role, full_name, city_id").eq("user_id", session.user.id).maybeSingle(),
            ]);
            if (!alive) return;
            setIsAdmin(!!adminMembership);
            if (profile?.full_name) { setProfileName(profile.full_name); setMasterName(profile.full_name); }
            if (profile?.city_id) setCityId(profile.city_id);
            if (profile?.role === "client" || profile?.role === "master") setRole(profile.role);
          })();
        }, 0);
      }
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  const chooseRole = async (nextRole: Role) => {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return;
    const fullName = String(profileName.trim() || auth.user.user_metadata?.full_name || auth.user.email?.split("@")[0] || "Пользователь");
    const { error } = await supabase.from("profiles").upsert({ user_id: auth.user.id, role: nextRole, full_name: fullName, city_id: cityId }, { onConflict: "user_id" });
    if (error) { Alert.alert("Не удалось сохранить профиль", error.message); return; }
    if (nextRole === "master") {
      const { error: masterError } = await supabase.from("master_profiles").upsert({ user_id: auth.user.id, display_name: fullName, is_visible: true }, { onConflict: "user_id" });
      if (masterError) { Alert.alert("Не удалось создать профиль мастера", masterError.message); return; }
    } else {
      const { error: hideError } = await supabase.from("master_profiles").update({ is_visible: false }).eq("user_id", auth.user.id);
      if (hideError) { Alert.alert("Не удалось скрыть профиль мастера", hideError.message); return; }
    }
    setProfileName(fullName);
    setMasterName(fullName);
    setRole(nextRole);
    setTab("home");
  };

  const saveProfile = async () => {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return;
    if (!profileName.trim()) { Alert.alert("Укажи настоящее имя", "Имя будет отображаться в профиле и в верхней панели."); return; }
    const { error } = await supabase.from("profiles").upsert({ user_id: auth.user.id, role, full_name: profileName.trim(), city_id: cityId }, { onConflict: "user_id" });
    if (error) { Alert.alert("Не удалось сохранить профиль", error.message); return; }
    await supabase.auth.updateUser({ data: { full_name: profileName.trim() } });
    if (role === "master") {
      let avatarPath: string | null = null;
      if (masterPhoto && !masterPhoto.startsWith("http")) {
        const response = await fetch(masterPhoto);
        const blob = await response.blob();
        const path = auth.user.id + "/avatar-" + Date.now() + ".jpg";
        const { error: uploadError } = await supabase.storage.from("hime-portfolio").upload(path, blob, { contentType: "image/jpeg", upsert: true });
        if (uploadError) { Alert.alert("Не удалось загрузить фото", uploadError.message); return; }
        avatarPath = path;
      }
      const masterPayload: any = { user_id: auth.user.id, display_name: masterName.trim() || profileName.trim(), bio: masterBio.trim(), is_visible: true };
      if (avatarPath) masterPayload.avatar_path = avatarPath;
      const { error: masterError } = await supabase.from("master_profiles").upsert(masterPayload, { onConflict: "user_id" });
      if (masterError) { Alert.alert("Имя сохранено, но профиль мастера не обновлён", masterError.message); return; }
      await supabase.from("master_services").delete().eq("master_id", auth.user.id);
      const serviceRows = prices.filter(p => p.title.trim()).map((p, i) => ({ master_id: auth.user.id, title: p.title.trim(), price: Number(String(p.amount).replace(",", ".").replace(/[^0-9.]/g, "")) || 0, is_active: true }));
      if (serviceRows.length) {
        const { error: serviceError } = await supabase.from("master_services").insert(serviceRows);
        if (serviceError) { Alert.alert("Профиль сохранён, но прайс не обновился", serviceError.message); return; }
      }
    }
    setMasterName(masterName.trim() || profileName.trim());
    Alert.alert("Сохранено", "Профиль, город и услуги сохранены.");
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) Alert.alert("Не удалось выйти", error.message);
    else { setRole(null); setSignedIn(false); }
  };

  useEffect(() => {
    let active = true;
    const loadPortfolio = async () => {
      if (role !== "master") return;
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;
      const { data, error } = await supabase.from("portfolio_items").select("id,media_path,media_type,caption").eq("master_id", auth.user.id).order("created_at", { ascending: false });
      if (error || !active) return;
      setPosts((data || []).map(item => ({ id:item.id, uri:supabase.storage.from("hime-portfolio").getPublicUrl(item.media_path).data.publicUrl, kind:item.media_type, caption:item.caption || "" })));
    };
    void loadPortfolio();
    return () => { active = false; };
  }, [role]);

  if (!authReady) return <SafeAreaView style={styles.safe}><View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}><HimeMonogram size={88} /><Text style={[styles.brand, { marginTop: 18 }]}>HIME <Text style={styles.brandAccent}>STUDIO</Text></Text><Text style={styles.small}>Восстанавливаем вход...</Text></View></SafeAreaView>;
  if (!signedIn) return <AuthScreen />;


  const pickMedia = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) { Alert.alert("Нужен доступ к галерее", "Разреши доступ, чтобы выбрать фото или видео работы."); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.All, allowsEditing: false, quality: 0.85 });
    if (!result.canceled && result.assets?.[0]) {
      const asset = result.assets[0];
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;
      const response = await fetch(asset.uri);
      const blob = await response.blob();
      const extension = asset.mimeType?.split("/")[1] || (asset.type === "video" ? "mp4" : "jpg");
      const path = auth.user.id + "/portfolio-" + Date.now() + "." + extension;
      const { error: uploadError } = await supabase.storage.from("hime-portfolio").upload(path, blob, { contentType: asset.mimeType || (asset.type === "video" ? "video/mp4" : "image/jpeg") });
      if (uploadError) { Alert.alert("Не удалось загрузить работу", uploadError.message); return; }
      const { data: prefs } = await supabase.from("user_preferences").select("is_portfolio_public").eq("user_id", auth.user.id).maybeSingle();
      const { data: row, error: insertError } = await supabase.from("portfolio_items").insert({ master_id: auth.user.id, media_path: path, media_type: asset.type === "video" ? "video" : "image", caption: postCaption.trim(), is_public: prefs?.is_portfolio_public !== false }).select("id").single();
      if (insertError) { Alert.alert("Файл загружен, но публикация не сохранена", insertError.message); return; }
      const publicUrl = supabase.storage.from("hime-portfolio").getPublicUrl(path).data.publicUrl;
      setPosts(old => [{ id: row.id, uri: publicUrl, kind: asset.type || "image", caption: postCaption.trim() }, ...old]);
      setPostCaption("");
    }
  };
  const deletePortfolioPost = async (postId: string | number) => {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return;
    const { data: item, error: fetchError } = await supabase.from("portfolio_items")
      .select("media_path").eq("id", postId).eq("master_id", auth.user.id).maybeSingle();
    if (fetchError || !item) {
      Alert.alert("Не удалось найти публикацию", fetchError?.message || "Обнови портфолио и попробуй ещё раз.");
      return;
    }
    const { error: deleteError } = await supabase.from("portfolio_items")
      .delete().eq("id", postId).eq("master_id", auth.user.id);
    if (deleteError) { Alert.alert("Не удалось удалить публикацию", deleteError.message); return; }
    const { error: storageError } = await supabase.storage.from("hime-portfolio").remove([item.media_path]);
    if (storageError) Alert.alert("Публикация удалена", "Запись удалена, но файл не удалось удалить из хранилища: " + storageError.message);
    setPosts(old => old.filter(post => post.id !== postId));
  };
  const pickMasterPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) { Alert.alert("Нужен доступ к галерее", "Разреши доступ, чтобы выбрать фото профиля."); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 0.85 });
    if (!result.canceled && result.assets?.[0]) setMasterPhoto(result.assets[0].uri);
  };

  if (!role && !isAdmin) return (
    <SafeAreaView style={styles.safe}><StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.welcome}>
        <View style={styles.brandLockup}><HimeMonogram size={54} /><View><Text style={styles.brand}>HIME</Text><Text style={styles.brandSub}>STUDIO</Text></View></View>
        <Text style={styles.kicker}>BEAUTY · NAIL COMMUNITY</Text>
        <View style={styles.heroArt}><HeroMascot /><Text style={styles.heroCaption}>ТВОЙ СТИЛЬ. ТВОИ ПРАВИЛА.</Text></View>
        <Text style={styles.welcomeTitle}>Добро пожаловать{ "\n" }в HIME STUDIO</Text>
        <Text style={styles.body}>Пространство для тех, кто создаёт красоту и выбирает её.</Text>
        <Button title="Я клиент" onPress={() => { void chooseRole("client"); }} />
        <Button title="Я мастер" secondary onPress={() => { void chooseRole("master"); }} />
        <Text style={styles.footnote}>Выбери роль один раз. Изменить её позже можно в настройках профиля.</Text>
      </ScrollView>
    </SafeAreaView>
  );

  const isClient = role === "client";
  const title = isClient ? "Найди свой стиль" : "Твоя студия начинается здесь";
  return (
    <SafeAreaView style={styles.safe}><StatusBar barStyle="dark-content" />
      <View style={styles.topbar}><TouchableOpacity onPress={() => setTab("home")}><Text style={styles.back}>‹ Главная</Text></TouchableOpacity><View style={{ alignItems: "center" }}><Text style={styles.brandSmall}>HIME <Text style={styles.brandAccent}>STUDIO</Text></Text><Text style={styles.headerName}>{profileName || masterName || "Ваш профиль"}</Text></View><View style={{flexDirection:"row",alignItems:"center",gap:12}}>{isAdmin && <TouchableOpacity onPress={() => setTab("admin")}><Text style={[styles.roleTag,{color:burgundy}]}>АДМИН</Text></TouchableOpacity>}<TouchableOpacity onPress={signOut}><Text style={styles.roleTag}>ВЫЙТИ</Text></TouchableOpacity></View></View>
      <Animated.ScrollView contentContainerStyle={styles.content} style={{ opacity: screenOpacity, transform: [{ translateY: screenTranslate }] }}>
        {tab === "home" && <>
          <View style={styles.homeHero}>
            <Text style={styles.homeEyebrow}>{isClient ? "HIME BEAUTY CLUB" : "HIME PRO · ДЛЯ МАСТЕРОВ"}</Text>
            <Text style={styles.homeHeroTitle}>{isClient ? "Твой следующий\nидеальный маникюр" : "Твоя работа.\nТвои клиенты."}</Text>
            <Text style={styles.homeHeroText}>{isClient ? "Вдохновение, красивые идеи и мастера рядом — в одном месте." : "Портфолио, клиенты и записи — собери свою студию в HIME."}</Text>
            <View style={styles.homeHeroPill}><Text style={styles.homeHeroPillText}>{isClient ? "✦ НАЙДИ СВОЙ СТИЛЬ" : "✦ РАЗВИВАЙ СВОЙ БРЕНД"}</Text></View>
            <View style={styles.homeHeroOrnament}><PremiumIcon name="sparkle" size={62} color="#D7A6B6" /><Text style={styles.homeHeroSpark}>✧</Text></View>
          </View>
          {isClient ? <>
            <SectionTitle title="Твой город" /><TouchableOpacity style={styles.citySelect} onPress={() => setCityPickerVisible(true)}><PremiumIcon name="search" size={21} color="#D7A6B6" /><View style={{flex:1}}><Text style={styles.citySelectLabel}>Сейчас выбран</Text><Text style={styles.citySelectValue}>{city || "Выбери город"}</Text></View><PremiumIcon name="chevron-right" size={17} color="#8D6674" /></TouchableOpacity>
            <SectionTitle title="Мастера рядом" />
            {masters.filter(m=>m.city.toLowerCase()===city.toLowerCase()).slice(0,1).map((m,i)=><MasterCard key={i} item={m} onPress={()=>{void openMaster(m);}} saved={saved.includes(m.user_id)} onToggleSaved={()=>{void toggleSaved(m.user_id);}} />)}
            <Button title="Найти мастера" onPress={()=>setTab("masters")}/><Button title="Мои записи и избранное" secondary onPress={()=>setTab("workspace")}/>
            <Button title="HIME PREMIUM · Дополнительные возможности" secondary onPress={()=>setTab("premium")}/>
            <Button title="HIME SERVICES · Все сервисы" secondary onPress={()=>setTab("services")}/>
          </> : <>
            <View style={styles.proWelcomeCard}><Text style={styles.proWelcomeEyebrow}>ТВОЁ ПРОСТРАНСТВО</Text><Text style={styles.proWelcomeTitle}>Добро пожаловать в HIME PRO</Text><Text style={styles.proWelcomeText}>Оформи профиль, покажи лучшие работы и принимай записи в удобном кабинете.</Text><Button title="Оформить профиль мастера" onPress={()=>setTab("profile")}/></View>
            <SectionTitle title="Быстрые действия"/>
            <View style={styles.proActionRow}><TouchableOpacity style={styles.proAction} onPress={()=>setTab("profile")}><PremiumIcon name="sparkle" size={22} color="#D7A6B6" /><Text style={styles.proActionTitle}>Портфолио</Text><Text style={styles.proActionText}>Добавь работы</Text></TouchableOpacity><TouchableOpacity style={styles.proAction} onPress={()=>setTab("workspace")}><PremiumIcon name="calendar" size={22} color="#D7A6B6" /><Text style={styles.proActionTitle}>Записи</Text><Text style={styles.proActionText}>Управляй графиком</Text></TouchableOpacity></View>
            <Button title="HIME SERVICES · Все сервисы" secondary onPress={()=>setTab("services")}/>
            <SectionTitle title="Мой прайс"/><View style={styles.proPriceCard}>{prices.map(p=><View style={styles.proPriceRow} key={p.id}><Text style={styles.proPriceName}>{p.title}</Text><Text style={styles.proPriceAmount}>{p.amount} ₽</Text></View>)}<Button title="Редактировать прайс" secondary onPress={()=>setTab("profile")}/></View>
            <SectionTitle title="План развития"/>{["Заполни описание и услуги","Опубликуй портфолио","Укажи город и свободное время","Собирай отзывы клиентов"].map((s,i)=><View style={styles.step} key={s}><Text style={styles.stepNo}>0{i+1}</Text><Text style={styles.stepText}>{s}</Text></View>)}
            <Button title="Открыть календарь и записи" onPress={()=>setTab("workspace")}/>
            <Button title="HIME PRO · Возможности подписки" secondary onPress={()=>setTab("premium")}/>
          </>}
        </>}
        {tab === "intelligence" && <HimeIntelligenceScreen role={role || "client"} isAdmin={isAdmin} onNavigateToMasters={() => setTab("masters")} onNavigateToWorkspace={() => setTab("workspace")} onNavigateToAdmin={() => setTab("admin")} />}
        {tab === "premium" && <PremiumScreen />}
        {tab === "services" && <HimeServicesScreen role={role || "client"} onNavigateToWorkspace={() => setTab("workspace")} />}
        {tab === "masters" && <>
          <Text style={styles.kicker}>FIND YOUR NAIL ARTIST</Text><Text style={styles.pageTitle}>Каталог мастеров</Text><Text style={styles.body}>Поиск по городу. Смотри портфолио, рейтинг и отзывы перед записью.</Text>
          <TextInput value={query} onChangeText={setQuery} placeholder="Поиск по имени или услуге" style={styles.input} /><Text style={styles.small}>Город каталога: {city}</Text>
          {filteredMasters.map((m, i) => <MasterCard key={m.user_id} item={m} onPress={() => { void openMaster(m); }} saved={saved.includes(m.user_id)} onToggleSaved={() => { void toggleSaved(m.user_id); }} />)}
          {filteredMasters.length === 0 && <Text style={styles.small}>В выбранном городе пока нет мастеров в демонстрационном списке. Другие города не показываются.</Text>}
        </>}

        {tab === "workspace" && <StudioWorkspace role={role || "client"} city={city} fullName={profileName || masterName} />}
        {tab === "settings" && <SettingsScreen role={role || "client"} onSwitchRole={() => { void chooseRole(isClient ? "master" : "client"); }} onSignOut={() => { void signOut(); }} />}
        {tab === "admin" && isAdmin && <AdminWorkspace />}
        {tab === "profile" && <>
          <Text style={styles.kicker}>YOUR HIME PROFILE</Text><Text style={styles.pageTitle}>{isClient ? "Мой профиль" : "Профиль мастера"}</Text>
          <View style={styles.profileTop}><PhotoPlaceholder /><View style={{ flex: 1 }}><Text style={styles.cardTitle}>{profileName || "Твоё имя"}</Text><Text style={styles.small}>Это имя видно в верхней панели приложения.</Text></View></View>
          <Text style={styles.label}>Настоящее имя и фамилия</Text><TextInput value={profileName} onChangeText={setProfileName} placeholder="Как к тебе обращаться" style={styles.input} />
          {isClient ? <><Text style={styles.label}>Мой город</Text><TouchableOpacity style={styles.input} onPress={() => setCityPickerVisible(true)}><Text style={{color:city ? ink : muted}}>{city || "Выбери город из списка"}</Text></TouchableOpacity><Text style={styles.small}>Смена города обновляет каталог мастеров.</Text></> : <><TouchableOpacity onPress={pickMasterPhoto} style={styles.profileTop}>{masterPhoto ? <Image source={{uri:masterPhoto}} style={styles.profileImage} /> : <PhotoPlaceholder />}<Text style={styles.small}>Нажми, чтобы загрузить своё фото</Text></TouchableOpacity><Text style={styles.label}>Имя мастера</Text><TextInput value={masterName} onChangeText={setMasterName} placeholder="Имя" style={styles.input} /><Text style={styles.label}>Город приёма</Text><TouchableOpacity style={styles.input} onPress={() => setCityPickerVisible(true)}><Text style={{color:city ? ink : muted}}>{city || "Выбери город из списка"}</Text></TouchableOpacity><Text style={styles.label}>О себе</Text><TextInput value={masterBio} onChangeText={setMasterBio} multiline placeholder="Опыт, подход к работе..." style={[styles.input,styles.multiline]} />
            <SectionTitle title="Моё портфолио" /><Text style={styles.small}>Твои работы — витрина мастерства. Нажми на карточку, чтобы открыть фото крупно.</Text><TextInput value={postCaption} onChangeText={setPostCaption} placeholder="Подпись к новой работе (необязательно)" style={[styles.input,styles.multiline]} multiline /><Button title="＋ Добавить фото или видео" onPress={pickMedia} />{posts.length === 0 && <View style={styles.portfolioEmpty}><Text style={styles.portfolioEmptyIcon}>✦</Text><Text style={styles.cardTitle}>Твоё портфолио начинается здесь</Text><Text style={styles.small}>Добавь первые работы — они появятся красивой галереей в две колонки.</Text></View>}<View style={styles.portfolioGrid}>{posts.map((post,index)=><View key={post.id} style={styles.portfolioCard}><TouchableOpacity activeOpacity={0.88} onPress={()=>setSelectedPortfolioPost(post)}>{post.kind === "video" ? <View style={[styles.portfolioMedia,styles.videoTile,{height:index%3===0?190:index%3===1?235:165}]}><Text style={styles.videoIcon}>▶</Text><Text style={styles.videoLabel}>ВИДЕО РАБОТА</Text></View> : <Image source={{uri:post.uri}} style={[styles.portfolioMedia,{height:index%3===0?190:index%3===1?235:165}]} resizeMode="cover" />}<View style={styles.portfolioCaption}><Text style={styles.tag}>{post.kind === "video" ? "ВИДЕО" : "РАБОТА"}</Text>{!!post.caption && <Text style={styles.portfolioCaptionText} numberOfLines={2}>{post.caption}</Text>}</View></TouchableOpacity><TouchableOpacity onPress={()=>{ void deletePortfolioPost(post.id); }} style={styles.deletePost}><Text style={styles.deletePostText}>Удалить</Text></TouchableOpacity></View>)}</View>
            <Text style={styles.label}>Услуги</Text><TextInput multiline placeholder="Перечисли услуги" style={[styles.input, styles.multiline]} />
            <Text style={styles.label}>Условия посещения</Text><TextInput multiline placeholder="Например: можно ли с детьми, есть ли животные, курение, парковка и другие важные детали." style={[styles.input, styles.multiline]} />
            <SectionTitle title="Условия посещения" /><TextInput multiline placeholder="Например: можно ли с детьми, есть ли парковка и другие условия..." style={[styles.input,styles.multiline]} /><SectionTitle title="Мой прайс · редактируй цены" />{prices.map(p => <View key={p.id} style={styles.priceEdit}><TextInput value={p.title} onChangeText={v=>setPrices(old=>old.map(x=>x.id===p.id?{...x,title:v}:x))} style={[styles.input,styles.priceName]} placeholder="Услуга" /><TextInput value={p.amount} onChangeText={v=>setPrices(old=>old.map(x=>x.id===p.id?{...x,amount:v}:x))} style={[styles.input,styles.priceAmount]} placeholder="Цена" keyboardType="decimal-pad" /><TouchableOpacity onPress={()=>setPrices(old=>old.filter(x=>x.id!==p.id))}><Text style={styles.remove}>×</Text></TouchableOpacity></View>)}<Button title="＋ Добавить услугу" secondary onPress={()=>setPrices(old=>[...old,{id:Date.now(),title:"",amount:""}])} /><Text style={styles.small}>Пока изменения хранятся только в текущем сеансе. Для публикации прайса всем клиентам подключим базу данных.</Text>
          </>}
          <Button title="Сохранить профиль" onPress={() => { void saveProfile(); }} /><SectionTitle title="Настройки аккаунта" /><Text style={styles.small}>Текущая роль: {isClient ? "Клиент" : "Мастер"}. Изменить тип аккаунта можно здесь, в настройках профиля.</Text><Button title={isClient ? "Переключиться на мастера" : "Переключиться на клиента"} secondary onPress={() => { void chooseRole(isClient ? "master" : "client"); }} />
        </>}
      </Animated.ScrollView>
      <View style={styles.nav}>
        {[["home","home","Главная"],["masters","search","Мастера"],["workspace","briefcase","Кабинет"],["services","heart","Сервисы"],["intelligence","sparkle","HIME AI"],["profile","user","Профиль"],["settings","settings","Настройки"]].map(([key, icon, label]) => <TouchableOpacity key={key} activeOpacity={0.72} onPress={() => setTab(key as Tab)} style={styles.navItem}><View style={[styles.navIconWrap,tab===key&&styles.navIconWrapActive]}><PremiumIcon name={icon as any} size={19} color={tab===key ? "#E7B8C6" : "#8D7D84"} strokeWidth={tab===key ? 1.8 : 1.55}/></View><Text style={[styles.navText, tab === key && styles.navTextActive]}>{label}</Text><View style={[styles.navDot, tab === key && styles.navDotActive]} /></TouchableOpacity>)}
      </View>
      <Modal visible={!!selectedPortfolioPost} animationType="fade" transparent onRequestClose={() => setSelectedPortfolioPost(null)}><View style={styles.portfolioModalBackdrop}><View style={styles.portfolioModal}><TouchableOpacity onPress={()=>setSelectedPortfolioPost(null)} style={styles.portfolioModalClose}><Text style={styles.portfolioModalCloseText}>×</Text></TouchableOpacity>{selectedPortfolioPost && <ScrollView contentContainerStyle={styles.portfolioModalContent}>{selectedPortfolioPost.kind === "video" ? <View style={[styles.videoTile,styles.portfolioFullMedia]}><Text style={styles.videoIcon}>▶</Text><Text style={styles.videoLabel}>ВИДЕО РАБОТА</Text></View> : <Image source={{uri:selectedPortfolioPost.uri}} style={styles.portfolioFullMedia} resizeMode="contain" />}<Text style={styles.sectionTitle}>{selectedPortfolioPost.kind === "video" ? "Видео работа" : "Работа мастера"}</Text>{!!selectedPortfolioPost.caption && <Text style={styles.body}>{selectedPortfolioPost.caption}</Text>}</ScrollView>}</View></View></Modal>
      <Modal visible={!!selectedMaster} animationType="slide" transparent onRequestClose={() => setSelectedMaster(null)}><View style={styles.modalBackdrop}><View style={styles.cityModal}><ScrollView keyboardShouldPersistTaps="handled">{selectedMaster && <><Text style={styles.pageTitle}>{selectedMaster.name}</Text>{role === "client" && <Button title="Пожаловаться на аккаунт" secondary onPress={() => setReportVisible(true)} />}{selectedMaster.promoted && <Text style={{color:burgundy,backgroundColor:"#2C101A",padding:7,borderRadius:8,alignSelf:"flex-start",fontSize:9,fontWeight:"800"}}>{selectedMaster.promotionPlan === "top" ? "★ В ТОПЕ ГОРОДА" : "✦ РЕКОМЕНДОВАННЫЙ МАСТЕР"}</Text>}<Text style={styles.small}>{selectedMaster.city}</Text><Text style={styles.stars}>{selectedMaster.rating === "—" ? "Пока без оценок" : "★ "+selectedMaster.rating} · {selectedMaster.reviews}</Text><Text style={styles.sectionTitle}>О мастере</Text><Text style={styles.body}>{selectedMaster.bio || "Мастер пока не добавил описание."}</Text><Text style={styles.sectionTitle}>Услуги</Text><Text style={styles.body}>{selectedMaster.work}</Text><Text style={styles.sectionTitle}>Отзывы клиентов</Text>{masterReviews.length ? masterReviews.map(r => <View key={r.id} style={styles.review}><Text style={styles.stars}>{"★".repeat(r.rating)}{"☆".repeat(5-r.rating)}</Text><Text style={styles.small}>{r.body || "Клиент оставил оценку без комментария."}</Text>{!!r.photo_path && <Image source={{uri:supabase.storage.from("hime-review-photos").getPublicUrl(r.photo_path).data.publicUrl}} style={{width:160,height:160,borderRadius:12,marginTop:8}} resizeMode="cover"/>}<Text style={styles.small}>{new Date(r.created_at).toLocaleDateString("ru-RU")}</Text></View>) : <Text style={styles.small}>Подтверждённых отзывов пока нет. Здесь будут отображаться только отзывы, привязанные к завершённым записям.</Text>}{role === "client" && <><Text style={styles.sectionTitle}>Не нашла удобное время?</Text><Text style={styles.small}>Оставь желаемую дату — при отмене записи подходящие клиенты получат уведомление.</Text><TextInput value={waitlistDate} onChangeText={setWaitlistDate} placeholder="Дата: ГГГГ-ММ-ДД" style={styles.input}/><View style={styles.row}><TextInput value={waitlistFrom} onChangeText={setWaitlistFrom} placeholder="С 10:00" style={[styles.input,{flex:1}]}/><TextInput value={waitlistTo} onChangeText={setWaitlistTo} placeholder="До 18:00" style={[styles.input,{flex:1}]}/></View><TextInput value={waitlistNote} onChangeText={setWaitlistNote} placeholder="Комментарий (необязательно)" style={styles.input}/><Button title="Встать в лист ожидания" secondary onPress={() => { void joinWaitlist(); }}/><Text style={styles.sectionTitle}>Выбери услугу</Text>{bookingServices.length ? <View style={styles.chips}>{bookingServices.map(service=><TouchableOpacity key={service.id} onPress={()=>{setSelectedBookingService(service);setSelectedBookingSlot("");}} style={[styles.chip,selectedBookingService?.id===service.id&&styles.chipActive]}><Text style={[styles.chipText,selectedBookingService?.id===service.id&&styles.chipTextActive]}>{service.title} · {service.price ? service.price+" ₽" : "цена уточняется"} · {service.duration_minutes} мин</Text></TouchableOpacity>)}</View> : <Text style={styles.small}>У мастера пока нет опубликованных услуг для онлайн-записи.</Text>}{!!selectedBookingService&&<><Text style={styles.sectionTitle}>Свободное время · ближайшие 14 дней</Text><Text style={styles.small}>Длительность: {selectedBookingService.duration_minutes} минут. Учитываются рабочие часы, перерывы, выходные и занятые записи.</Text>{bookingDays.length ? bookingDays.map(day=><View key={day.date} style={{marginTop:12}}><Text style={styles.cardTitle}>{day.label}</Text><View style={styles.chips}>{day.slots.map(slot=><TouchableOpacity key={slot.iso} onPress={()=>setSelectedBookingSlot(slot.iso)} style={[styles.chip,selectedBookingSlot===slot.iso&&styles.chipActive]}><Text style={[styles.chipText,selectedBookingSlot===slot.iso&&styles.chipTextActive]}>{slot.label}</Text></TouchableOpacity>)}</View></View>) : <Text style={styles.small}>Свободных интервалов нет или мастер ещё не настроил рабочий график.</Text>}{!!selectedBookingSlot&&<Text style={styles.stars}>Выбрано: {new Date(selectedBookingSlot).toLocaleString("ru-RU")}</Text>}<TextInput value={bookingNote} onChangeText={setBookingNote} placeholder="Комментарий к записи (необязательно)" style={[styles.input,styles.multiline]} multiline/><Button title="Отправить заявку на выбранное время" onPress={() => { void createBooking(); }}/></>}</>}</>}</ScrollView><Button title="Закрыть профиль" secondary onPress={() => setSelectedMaster(null)}/></View></View></Modal>
      <ReportAccountModal visible={reportVisible} targetUserId={selectedMaster?.user_id || null} onClose={() => setReportVisible(false)} />
      <Modal visible={cityPickerVisible} animationType="slide" transparent onRequestClose={() => setCityPickerVisible(false)}><View style={styles.modalBackdrop}><View style={styles.cityModal}><Text style={styles.sectionTitle}>Выбери город</Text><TextInput value={citySearch} onChangeText={setCitySearch} placeholder="Поиск города или региона" style={styles.input} /><ScrollView keyboardShouldPersistTaps="handled">{cities.filter(x => (x.name+" "+(x.region||"")).toLowerCase().includes(citySearch.toLowerCase())).map(x => <TouchableOpacity key={x.id} style={styles.cityOption} onPress={() => { setCity(x.name); setCityId(x.id); setMasterCity(x.name); setCityPickerVisible(false); setCitySearch(""); }}><Text style={styles.cardTitle}>{x.name}</Text><Text style={styles.small}>{x.region || "Россия"}</Text></TouchableOpacity>)}</ScrollView><Button title="Закрыть" secondary onPress={() => setCityPickerVisible(false)} /></View></View></Modal>
    </SafeAreaView>
  );
}


function AnimeMascot() {
  return (
    <View style={styles.mascotStage}>
      <View style={styles.mascotHalo} />
      <View style={styles.mascotHairBack} />
      <View style={styles.mascotBody} />
      <View style={styles.mascotNeck} />
      <View style={styles.mascotFace}>
        <View style={styles.mascotFringe} />
        <View style={styles.mascotEyeRow}>
          <View style={styles.mascotEye}><View style={styles.mascotEyeShine} /></View>
          <View style={styles.mascotEye}><View style={styles.mascotEyeShine} /></View>
        </View>
        <View style={styles.mascotBlushLeft} /><View style={styles.mascotBlushRight} />
        <View style={styles.mascotMouth} />
      </View>
      <View style={styles.mascotHairSideLeft} /><View style={styles.mascotHairSideRight} />
      <View style={styles.mascotArm}><View style={styles.mascotHand}><View style={styles.mascotNail} /><View style={[styles.mascotNail, styles.mascotNailTwo]} /><View style={[styles.mascotNail, styles.mascotNailThree]} /></View></View>
      <View style={styles.mascotBow}><View style={styles.mascotBowLoop} /><View style={[styles.mascotBowLoop, styles.mascotBowLoopRight]} /><View style={styles.mascotBowKnot} /></View>
      <View style={styles.mascotSparkle}><Text style={styles.mascotSparkleText}>✦</Text></View>
    </View>
  );
}

function MasterCard({ item, onPress, saved = false, onToggleSaved }: { item: typeof masters[number]; onPress: () => void; saved?: boolean; onToggleSaved?: () => void }) {
  const avatar = item.avatar_path ? supabase.storage.from("hime-portfolio").getPublicUrl(item.avatar_path).data.publicUrl : null;
  return <View style={styles.masterCard}>{item.promoted && <Text style={{color:burgundy,backgroundColor:"#2C101A",padding:7,borderRadius:8,alignSelf:"flex-start",fontSize:9,fontWeight:"800",marginBottom:8}}>{item.promotionPlan === "top" ? "★ В ТОПЕ ГОРОДА" : "✦ РЕКОМЕНДОВАННЫЙ МАСТЕР"}</Text>}<View style={styles.masterRow}>{avatar ? <Image source={{uri:avatar}} style={styles.profileImage} /> : <PhotoPlaceholder />}<View style={{ flex: 1 }}><Text style={styles.cardTitle}>{item.name}</Text><Text style={styles.small}>{item.city}</Text><Text style={styles.stars}>{item.rating === "—" ? "Без оценок" : "★ "+item.rating} <Text style={styles.small}>· {item.reviews}</Text></Text></View></View><Text style={styles.small}>{item.work}</Text><Button title="Посмотреть профиль и отзывы" secondary onPress={onPress} />{onToggleSaved && <Button title={saved ? "♥ В избранном · Убрать" : "♡ В избранное"} secondary onPress={onToggleSaved} />}</View>;
}

const styles = StyleSheet.create({
  homeHero: { backgroundColor:"#35101E", borderRadius:24, padding:22, minHeight:220, marginTop:12, marginBottom:22, overflow:"hidden" }, homeEyebrow:{color:"#E8C9D2",fontSize:9,fontWeight:"800",letterSpacing:2.4}, homeHeroTitle:{color:"#FFF8F7",fontSize:30,lineHeight:36,fontWeight:"600",fontFamily:"Georgia",marginTop:18,maxWidth:"85%"}, homeHeroText:{color:"#F0DDE2",fontSize:12,lineHeight:19,marginTop:10,maxWidth:"82%"}, homeHeroPill:{alignSelf:"flex-start",backgroundColor:"#8A4059",paddingHorizontal:12,paddingVertical:8,borderRadius:20,marginTop:18}, homeHeroPillText:{color:"#FFF",fontSize:8,fontWeight:"800",letterSpacing:1}, homeHeroOrnament:{position:"absolute",right:-8,bottom:12,width:112,height:112,borderRadius:56,borderWidth:1,borderColor:"#B77A8D",alignItems:"center",justifyContent:"center",opacity:.8}, homeHeroFlower:{color:"#E9C5D0",fontSize:76}, homeHeroSpark:{position:"absolute",right:13,top:4,color:"#FFF",fontSize:24}, citySelect:{backgroundColor:"#151014",borderRadius:16,borderWidth:1,borderColor:"#34212A",padding:14,flexDirection:"row",alignItems:"center",gap:12}, citySelectIcon:{fontSize:24,color:burgundy}, citySelectLabel:{fontSize:10,color:muted}, citySelectValue:{fontSize:14,color:ink,fontWeight:"800",marginTop:3}, citySelectArrow:{fontSize:26,color:burgundy}, homeQuickGrid:{flexDirection:"row",flexWrap:"wrap",gap:9}, homeQuickCard:{width:"48%",backgroundColor:"#151014",borderRadius:16,padding:15,borderWidth:1,borderColor:"#432331"}, homeQuickIcon:{fontSize:24,color:burgundy}, homeQuickLabel:{fontSize:12,color:ink,fontWeight:"700",marginTop:8}, proWelcomeCard:{backgroundColor:"#211319",borderRadius:20,padding:18,marginTop:12}, proWelcomeEyebrow:{color:"#D7A6B6",fontSize:9,fontWeight:"800",letterSpacing:2}, proWelcomeTitle:{color:ink,fontSize:22,fontWeight:"800",marginTop:10}, proWelcomeText:{color:"#74636A",fontSize:12,lineHeight:19,marginTop:8,marginBottom:10}, proActionRow:{flexDirection:"row",gap:10}, proAction:{flex:1,backgroundColor:"#151014",borderRadius:16,padding:15,borderWidth:1,borderColor:"#432331"}, proActionIcon:{fontSize:24,color:burgundy}, proActionTitle:{fontSize:13,color:ink,fontWeight:"800",marginTop:8}, proActionText:{fontSize:10,color:muted,marginTop:4}, proPriceCard:{backgroundColor:"#151014",borderRadius:16,padding:15,borderWidth:1,borderColor:"#34212A"}, proPriceRow:{flexDirection:"row",justifyContent:"space-between",paddingVertical:8,borderBottomWidth:1,borderBottomColor:"#34212A"}, proPriceName:{fontSize:12,color:ink}, proPriceAmount:{fontSize:12,color:"#D7A6B6",fontWeight:"800"},
  safe: { flex: 1, backgroundColor: paper }, welcome: { flexGrow: 1, padding: 26, justifyContent: "center" },
  brand: { fontSize: 24, letterSpacing: 5, fontWeight: "800", color: ink }, brandLockup: { flexDirection: "row", alignItems: "center", gap: 13, marginBottom: 8 }, brandSub: { color: "#C2A373", fontSize: 8, fontWeight: "800", letterSpacing: 4, marginTop: 4 }, brandSmall: { fontSize: 15, letterSpacing: 2, fontWeight: "800", color: ink }, brandAccent: { color: burgundy },
  kicker: { color: burgundy, letterSpacing: 3, fontSize: 10, fontWeight: "800", marginTop: 24, marginBottom: 10 },
  heroArt: { height: 230, marginTop: 28, marginBottom: 26, borderRadius: 18, backgroundColor: "#1B1014", alignItems: "center", justifyContent: "flex-end", overflow: "hidden", paddingBottom: 15 }, heroCaption: { color: burgundy, fontSize: 9, letterSpacing: 3, fontWeight: "700" },
  mascotStage: { width: 230, height: 188, alignItems: "center", justifyContent: "flex-end" }, mascotHalo: { position: "absolute", width: 166, height: 166, borderRadius: 83, backgroundColor: "#32121F", top: 10 }, mascotHairBack: { position: "absolute", width: 116, height: 142, borderTopLeftRadius: 58, borderTopRightRadius: 58, borderBottomLeftRadius: 34, borderBottomRightRadius: 34, backgroundColor: "#351522", top: 19 }, mascotBody: { position: "absolute", width: 116, height: 64, borderTopLeftRadius: 55, borderTopRightRadius: 55, backgroundColor: "#76263E", bottom: 0 }, mascotNeck: { position: "absolute", width: 27, height: 28, backgroundColor: "#F2C7B9", borderBottomLeftRadius: 12, borderBottomRightRadius: 12, bottom: 48, zIndex: 2 }, mascotFace: { position: "absolute", width: 84, height: 100, borderRadius: 42, backgroundColor: "#F6D2C5", top: 42, zIndex: 3, alignItems: "center" }, mascotFringe: { position: "absolute", top: -3, width: 88, height: 48, borderTopLeftRadius: 45, borderTopRightRadius: 45, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, backgroundColor: "#351522" }, mascotEyeRow: { position: "absolute", top: 48, width: 56, flexDirection: "row", justifyContent: "space-between" }, mascotEye: { width: 13, height: 18, borderRadius: 9, backgroundColor: "#351522", alignItems: "flex-end", padding: 3 }, mascotEyeShine: { width: 4, height: 5, borderRadius: 3, backgroundColor: "#151014" }, mascotBlushLeft: { position: "absolute", left: 8, top: 68, width: 15, height: 6, borderRadius: 8, backgroundColor: "#E9A4A5", opacity: 0.65 }, mascotBlushRight: { position: "absolute", right: 8, top: 68, width: 15, height: 6, borderRadius: 8, backgroundColor: "#E9A4A5", opacity: 0.65 }, mascotMouth: { position: "absolute", top: 76, width: 10, height: 5, borderBottomWidth: 2, borderColor: "#A85C68", borderRadius: 8 }, mascotHairSideLeft: { position: "absolute", left: 58, top: 68, width: 25, height: 88, borderBottomLeftRadius: 22, borderBottomRightRadius: 20, backgroundColor: "#351522", zIndex: 4, transform: [{ rotate: "8deg" }] }, mascotHairSideRight: { position: "absolute", right: 58, top: 67, width: 25, height: 90, borderBottomLeftRadius: 20, borderBottomRightRadius: 22, backgroundColor: "#351522", zIndex: 4, transform: [{ rotate: "-8deg" }] }, mascotArm: { position: "absolute", right: 45, bottom: 21, width: 22, height: 75, borderRadius: 14, backgroundColor: "#F2C7B9", zIndex: 5, transform: [{ rotate: "-42deg" }] }, mascotHand: { position: "absolute", top: -12, left: -7, width: 35, height: 29, borderRadius: 18, backgroundColor: "#F2C7B9", transform: [{ rotate: "20deg" }] }, mascotNail: { position: "absolute", top: 4, left: 7, width: 6, height: 9, borderRadius: 4, backgroundColor: "#8E2948", borderWidth: 1, borderColor: "#F5D6D5" }, mascotNailTwo: { left: 16, top: 1 }, mascotNailThree: { left: 24, top: 5 }, mascotBow: { position: "absolute", top: 24, right: 65, zIndex: 6, flexDirection: "row" }, mascotBowLoop: { width: 17, height: 13, borderRadius: 10, backgroundColor: "#9A3652", transform: [{ rotate: "25deg" }] }, mascotBowLoopRight: { transform: [{ rotate: "-25deg" }] }, mascotBowKnot: { position: "absolute", width: 8, height: 8, borderRadius: 5, backgroundColor: "#D9A9A9", left: 13, top: 3 }, mascotSparkle: { position: "absolute", left: 36, top: 47 }, mascotSparkleText: { color: "#A65A70", fontSize: 22 },
  welcomeTitle: { color: ink, fontSize: 32, lineHeight: 39, fontWeight: "600", fontFamily: "Georgia" }, pageTitle: { color: ink, fontSize: 30, lineHeight: 36, fontWeight: "600", fontFamily: "Georgia" }, body: { color: muted, fontSize: 14, lineHeight: 21, marginTop: 10, marginBottom: 18 },
  button: { backgroundColor: burgundy, borderRadius: 12, padding: 16, alignItems: "center", marginTop: 10 }, buttonSecondary: { backgroundColor: "#211319", borderWidth: 1, borderColor: "#432331" }, buttonText: { color: "#FFF", fontSize: 14, fontWeight: "700" }, buttonTextSecondary: { color: burgundy },
  footnote: { color: muted, fontSize: 11, textAlign: "center", marginTop: 18 }, topbar: { height: 64, paddingHorizontal: 18, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: 1, borderColor: "#34212A" }, headerName: { color: muted, fontSize: 10, marginTop: 3, maxWidth: 190 }, back: { color: burgundy, fontWeight: "700" }, roleTag: { color: muted, fontSize: 9, letterSpacing: 2 },
  content: { padding: 20, paddingBottom: 35 }, sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 22, marginBottom: 12 }, sectionTitle: { color: ink, fontSize: 19, fontWeight: "600", fontFamily: "Georgia" }, action: { color: "#D7A6B6", fontSize: 11, fontWeight: "700" },
  input: { backgroundColor: "#151014", borderWidth: 1, borderColor: "#34212A", borderRadius: 11, paddingHorizontal: 14, paddingVertical: 13, color: ink, marginBottom: 10, fontSize: 14 }, label: { color: ink, fontWeight: "700", marginTop: 12, marginBottom: 7, fontSize: 12 }, multiline: { minHeight: 90, textAlignVertical: "top" },
  designCard: { backgroundColor: "#151014", borderRadius: 15, overflow: "hidden", marginBottom: 14, borderWidth: 1, borderColor: "#34212A" }, designVisual: { height: 138, justifyContent: "center", alignItems: "center" }, visualDark: { backgroundColor: "#3C1725" }, visualLight: { backgroundColor: "#211319" }, visualMark: { color: "#C99AA8", fontSize: 58 }, visualLabel: { color: "#D9B8C1", letterSpacing: 3, fontSize: 8, marginTop: 2 }, designInfo: { padding: 14 }, tag: { color: "#D7A6B6", fontSize: 9, letterSpacing: 1.5, textTransform: "uppercase" }, cardTitle: { color: ink, fontSize: 15, fontWeight: "700", marginTop: 4 }, small: { color: muted, fontSize: 11, lineHeight: 17, marginTop: 4 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginBottom: 16 }, chip: { borderWidth: 1, borderColor: "#432331", borderRadius: 20, paddingHorizontal: 13, paddingVertical: 8 }, chipActive: { backgroundColor: burgundy, borderColor: burgundy }, chipText: { color: muted, fontSize: 11 }, chipTextActive: { color: "#FFF" },
  masterCard: { backgroundColor: "#151014", borderRadius: 15, borderWidth: 1, borderColor: "#34212A", padding: 14, marginTop: 12 }, row: { flexDirection: "row", gap: 8, alignItems: "center" }, masterRow: { flexDirection: "row", gap: 13, alignItems: "center", marginBottom: 12 }, photo: { width: 76, height: 76, borderRadius: 38, backgroundColor: "#151014", borderWidth: 1, borderColor: "#34212A", alignItems: "center", justifyContent: "center" }, photoPlus: { color: burgundy, fontSize: 25 }, photoHint: { color: muted, fontSize: 8 }, stars: { color: "#A66B36", fontWeight: "800", marginTop: 5, fontSize: 12 }, reviewText: { color: "#B9A6AC", fontSize: 12, fontStyle: "italic", marginTop: 10 },
  profileImage: { width: 76, height: 76, borderRadius: 38 }, portfolioEmpty: { backgroundColor:"#211319", borderRadius:16, padding:22, alignItems:"center", marginTop:14 }, portfolioEmptyIcon:{fontSize:28,color:burgundy,marginBottom:8}, portfolioGrid:{flexDirection:"row",flexWrap:"wrap",justifyContent:"space-between",marginTop:14}, portfolioCard:{width:"48.5%",backgroundColor:"#151014",borderRadius:14,overflow:"hidden",marginBottom:12,borderWidth:1,borderColor:"#34212A"}, portfolioMedia:{width:"100%",borderRadius:0,backgroundColor:"#211319"}, portfolioCaption:{padding:10}, portfolioCaptionText:{color:ink,fontSize:12,fontWeight:"600",marginTop:5}, deletePostText:{color:burgundy,fontSize:11,fontWeight:"600"}, portfolioModalBackdrop:{flex:1,backgroundColor:"rgba(16,7,11,0.94)",justifyContent:"center",padding:12}, portfolioModal:{maxHeight:"94%",backgroundColor:paper,borderRadius:20,overflow:"hidden"}, portfolioModalClose:{alignSelf:"flex-end",paddingHorizontal:18,paddingTop:8,zIndex:2},portfolioModalCloseText:{fontSize:32,color:burgundy},portfolioModalContent:{padding:14,paddingTop:0},portfolioFullMedia:{width:"100%",height:460,borderRadius:14,backgroundColor:"#21141A"}, postCard: { backgroundColor: "#151014", borderRadius: 14, padding: 12, marginTop: 14 }, postImage: { width: "100%", height: 230, borderRadius: 10 }, videoTile: { width: "100%", height: 230, borderRadius: 10, backgroundColor: "#3C1725", alignItems: "center", justifyContent: "center" }, videoIcon: { color: "#FFF", fontSize: 38 }, videoLabel: { color: "#EADBDD", letterSpacing: 2, fontSize: 10, marginTop: 8 }, deletePost: { alignSelf: "flex-end", paddingVertical: 8 }, priceLine: { color: ink, fontSize: 13, paddingVertical: 8 }, priceEdit: { flexDirection: "row", alignItems: "center", gap: 6 }, priceName: { flex: 1 }, priceAmount: { width: 90 }, remove: { color: burgundy, fontSize: 25, paddingHorizontal: 5 },
  masterIntro: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: "#211319", padding: 14, borderRadius: 15, marginVertical: 12 }, step: { flexDirection: "row", alignItems: "center", paddingVertical: 13, borderBottomWidth: 1, borderColor: "#34212A" }, stepNo: { color: burgundy, fontWeight: "800", marginRight: 14 }, stepText: { color: ink, fontSize: 13 }, profileTop: { flexDirection: "row", gap: 14, alignItems: "center", marginVertical: 20 }, review: { backgroundColor: "#151014", borderRadius: 12, padding: 14 }, modalBackdrop: { flex:1, backgroundColor:"rgba(20,10,14,0.45)", justifyContent:"flex-end" }, cityModal: { height:"82%", backgroundColor:paper, borderTopLeftRadius:22, borderTopRightRadius:22, padding:20 }, cityOption: { paddingVertical:12, borderBottomWidth:1, borderColor:"#34212A" }, nav: { height: 76, borderTopWidth: 1, borderColor: "#34212A", backgroundColor: "#0D090B", flexDirection: "row", justifyContent: "space-around", alignItems: "center", paddingTop: 4 }, navItem: { alignItems: "center", justifyContent: "center", flex: 1 }, navIconWrap: { width: 34, height: 30, alignItems: "center", justifyContent: "center", borderRadius: 11 }, navIconWrapActive: { backgroundColor: "#32121F", borderWidth: 1, borderColor: "#542238" }, navText: { color: "#8D7D84", fontSize: 9, letterSpacing: 0.2, marginTop: 3 }, navTextActive: { color: "#E7B8C6", fontWeight: "700" }, navDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: "transparent", marginTop: 4 }, navDotActive: { backgroundColor: "#C77B94" }
});