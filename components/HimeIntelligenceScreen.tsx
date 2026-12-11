import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { supabase } from "../lib/supabase";
import HimeMonogram from "./HimeMonogram";
import { HeroMascot } from "./HimeArtwork";
import PremiumIcon from "./PremiumIcon";

type Role = "client" | "master";
type ModuleId = "assistant" | "nail-advisor" | "smart-booking" | "master" | "photo-studio" | "admin";
type Message = { role: "user" | "assistant"; content: string };
type MasterRow = { user_id: string; display_name: string; bio: string | null; avatar_path: string | null; services: string[]; city: string };

const modules: { id: ModuleId; title: string; subtitle: string; description: string; icon: "sparkle" | "calendar" | "briefcase" | "user" | "shield"; roles: (Role | "admin")[] }[] = [
  { id: "nail-advisor", title: "AI NAIL ADVISOR", subtitle: "Подбор твоего стиля", description: "Форма, длина, оттенки и идеи дизайна.", icon: "sparkle", roles: ["client", "master"] },
  { id: "smart-booking", title: "SMART BOOKING", subtitle: "Умная запись", description: "Поиск мастеров и переход к свободным окнам.", icon: "calendar", roles: ["client"] },
  { id: "assistant", title: "HIME AI ASSISTANT", subtitle: "Beauty-консьерж", description: "Ответы, рекомендации и помощь с услугами.", icon: "user", roles: ["client", "master"] },
  { id: "master", title: "AI MASTER", subtitle: "Помощник мастера", description: "Сводка дня, задачи и тексты для клиентов.", icon: "briefcase", roles: ["master"] },
  { id: "photo-studio", title: "AI PHOTO STUDIO", subtitle: "Портфолио мастера", description: "Подготовка фото, подписи и публикация работ.", icon: "sparkle", roles: ["master"] },
  { id: "admin", title: "AI ADMIN COPILOT", subtitle: "Помощник администратора", description: "Сводка жалоб и обращений. Решения остаются за человеком.", icon: "shield", roles: ["admin"] },
];

function nailFallback(shape: string, length: string, color: string, occasion: string) {
  const base = color === "Бордовый" ? "глубокий бордовый" : color === "Молочный" ? "молочно-кремовый" : color === "Нюд" ? "полупрозрачный нюд" : color.toLowerCase();
  const detail = occasion === "Праздник" || occasion === "Свадьба" ? "тонкий жемчужный акцент" : occasion === "Отпуск" ? "микро-цветочный акцент" : "минималистичная тонкая линия";
  return "БАЗОВАЯ ПОДБОРКА ПО ТВОИМ ПАРАМЕТРАМ\n\n1. Чистый минимализм: " + shape.toLowerCase() + ", " + length.toLowerCase() + " длина, " + base + " покрытие.\n\n2. Акцентный нюд: та же форма, мягкий градиент и " + detail + ".\n\n3. Современная классика: " + base + " база, тонкий френч и один акцентный ноготь.\n\nЭто предварительные идеи по выбранным параметрам, не ответ AI-модели.";
}
function masterFallback(bookings: any[], tasks: any[]) {
  const pending = bookings.filter(x => x.status === "pending").length;
  const confirmed = bookings.filter(x => x.status === "confirmed").length;
  const lines = bookings.map(x => new Date(x.starts_at).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" }) + " · " + (x.status === "pending" ? "подтвердить заявку" : x.status === "confirmed" ? "подготовиться к визиту" : x.status));
  const taskLines = tasks.map(x => "• " + x.title);
  return "ПЛАН ПО ДАННЫМ ТВОЕГО КАБИНЕТА\n\nЗаписи: " + bookings.length + " (подтверждены: " + confirmed + ", ожидают: " + pending + ").\n\n" + (lines.length ? lines.join("\n") : "Сегодня записей нет.") + "\n\nЗадачи:\n" + (taskLines.length ? taskLines.join("\n") : "Активных задач нет.") + "\n\nЭто автоматическая сводка, не AI-генерация.";
}
function captionFallback(details: string) {
  const subject = details.trim() || "маникюр с аккуратным акцентом";
  return "1. " + subject + ". Эстетика в деталях.\n\n2. Чистая работа, точность линий и внимание к каждой детали: " + subject + ".\n\n3. " + subject + " для тех, кто ценит сдержанную красоту.\n\nЭто шаблонные подписи. AI-генерация включится после подключения модели.";
}
function assistantFallback(text: string, role: Role) {
  const q = text.toLowerCase();
  if (q.includes("запис") || q.includes("мастер") || q.includes("свободн")) return "Для подбора мастера открой Smart Booking. Он покажет опубликованные профили и переведёт в каталог, где можно проверить реальные свободные интервалы.";
  if (q.includes("дизайн") || q.includes("цвет") || q.includes("форма") || q.includes("ногт")) return "Открой AI Nail Advisor и выбери форму, длину, палитру и повод. Я подготовлю базовые варианты, а после подключения модели появятся персональные AI-рекомендации.";
  if (role === "master" && (q.includes("план") || q.includes("клиент") || q.includes("день"))) return "Открой AI Master. Там загружается реальное расписание и список задач на сегодня.";
  return "Я HIME Assistant. Сейчас доступны навигация по функциям, базовые подборки, расписание и публикация фото. Для свободных AI-ответов нужен серверный ключ модели.";
}
const palette = {
  bg: "#090709", panel: "#171113", panel2: "#211319", line: "#38232B",
  gold: "#C2A373", cream: "#F5F0EB", muted: "#A89AA0", burgundy: "#7A263F",
  rose: "#B77A8D", green: "#79A987",
};

function Action({ title, onPress, secondary = false, disabled = false }: { title: string; onPress: () => void; secondary?: boolean; disabled?: boolean }) {
  return <TouchableOpacity disabled={disabled} activeOpacity={0.82} onPress={onPress} style={[s.button, secondary && s.secondary, disabled && s.disabled]}><Text style={[s.buttonText, secondary && s.secondaryText]}>{title}</Text></TouchableOpacity>;
}
function Chip({ title, active, onPress }: { title: string; active: boolean; onPress: () => void }) {
  return <TouchableOpacity onPress={onPress} style={[s.chip, active && s.chipActive]}><Text style={[s.chipText, active && s.chipTextActive]}>{title}</Text></TouchableOpacity>;
}
function Heading({ children }: { children: string }) { return <Text style={s.heading}>{children}</Text>; }

export default function HimeIntelligenceScreen({ role, isAdmin, onNavigateToMasters, onNavigateToWorkspace, onNavigateToAdmin }: { role: Role; isAdmin: boolean; onNavigateToMasters: () => void; onNavigateToWorkspace: () => void; onNavigateToAdmin: () => void }) {
  const [active, setActive] = useState<ModuleId | null>(null);
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<Message[]>([{ role: "assistant", content: "Привет! Я HIME. Помогу выбрать дизайн, разобраться с услугами или найти мастера. Что тебя интересует?" }]);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [shape, setShape] = useState("Миндаль");
  const [length, setLength] = useState("Средняя");
  const [color, setColor] = useState("Молочный");
  const [occasion, setOccasion] = useState("На каждый день");
  const [city, setCity] = useState("");
  const [service, setService] = useState("Маникюр");
  const [masters, setMasters] = useState<MasterRow[]>([]);
  const [loadingMasters, setLoadingMasters] = useState(false);
  const [todayBookings, setTodayBookings] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [loadingDay, setLoadingDay] = useState(false);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoCaption, setPhotoCaption] = useState("");
  const [photoDetails, setPhotoDetails] = useState("");
  const [photoMime, setPhotoMime] = useState("image/jpeg");
  const [adminReports, setAdminReports] = useState<any[]>([]);
  const [adminTickets, setAdminTickets] = useState<any[]>([]);
  const [loadingAdmin, setLoadingAdmin] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);

  const callAI = useCallback(async (assistant: string, text: string, history: Message[] = [], context: Record<string, unknown> = {}) => {
    const { data, error } = await supabase.functions.invoke("hime-ai", {
      body: { assistant, prompt: text, history: history.slice(-8), context },
    });
    if (error) {
      let responseMessage = (data as any)?.error;
      if (!responseMessage && (error as any).context?.json) {
        try { responseMessage = (await (error as any).context.json())?.error; } catch {}
      }
      throw new Error(responseMessage || error.message || "Не удалось связаться с AI-сервисом.");
    }
    if (!data?.reply || typeof data.reply !== "string") throw new Error(data?.error || "AI-сервис вернул пустой ответ.");
    return data.reply as string;
  }, []);

  const sendMessage = async () => {
    const text = prompt.trim();
    if (!text || busy) return;
    const next = [...messages, { role: "user" as const, content: text }];
    setMessages(next);
    setPrompt("");
    setBusy(true);
    try {
      const reply = await callAI("assistant", text, messages);
      setMessages([...next, { role: "assistant", content: reply }]);
    } catch (error: any) {
      setMessages([...next, { role: "assistant", content: assistantFallback(text, role) }]);
    } finally { setBusy(false); }
  };

  const getNailAdvice = async () => {
    setBusy(true); setResult("");
    const text = "Подбери дизайн маникюра. Форма: " + shape + ". Длина: " + length + ". Палитра: " + color + ". Повод: " + occasion + ". Предложи 3 конкретных варианта, объясни сочетание и уход. Не ставь диагнозы по фото.";
    try { setResult(await callAI("nail-advisor", text, [], { shape, length, color, occasion })); }
    catch { setResult(nailFallback(shape, length, color, occasion)); }
    finally { setBusy(false); }
  };

  const loadMasters = useCallback(async () => {
    setLoadingMasters(true);
    const { data, error } = await supabase.from("master_profiles").select("user_id,display_name,bio,avatar_path,show_city").eq("is_visible", true).limit(30);
    if (error) { Alert.alert("Каталог временно недоступен", error.message); setMasters([]); setLoadingMasters(false); return; }
    const ids = (data || []).map(x => x.user_id);
    const [{ data: services }, { data: profiles }] = await Promise.all([
      ids.length ? supabase.from("master_services").select("master_id,title").in("master_id", ids).eq("is_active", true) : Promise.resolve({ data: [] as any[] }),
      ids.length ? supabase.from("profiles").select("user_id,city_id").in("user_id", ids) : Promise.resolve({ data: [] as any[] }),
    ]);
    const cityIds = [...new Set((profiles || []).map(x => x.city_id).filter(Boolean))];
    const { data: cityRows } = cityIds.length ? await supabase.from("cities").select("id,name").in("id", cityIds) : { data: [] as any[] };
    const byMaster = new Map<string, string[]>();
    (services || []).forEach(x => byMaster.set(x.master_id, [...(byMaster.get(x.master_id) || []), x.title]));
    const cityById = new Map((cityRows || []).map(x => [x.id, x.name]));
    const cityByMaster = new Map((profiles || []).map(x => [x.user_id, cityById.get(x.city_id) || ""]));
    setMasters((data || []).map(x => ({ ...x, display_name: x.display_name || "Мастер HIME", services: byMaster.get(x.user_id) || [], city: x.show_city === false ? "" : cityByMaster.get(x.user_id) || "" })));
    setLoadingMasters(false);
  }, []);

  const loadMasterDay = useCallback(async () => {
    setLoadingDay(true);
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { setLoadingDay(false); return; }
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const end = new Date(start); end.setDate(end.getDate() + 1);
    const [{ data: bookingRows, error: bookingError }, { data: taskRows, error: taskError }] = await Promise.all([
      supabase.from("bookings").select("id,starts_at,status").eq("master_id", auth.user.id).gte("starts_at", start.toISOString()).lt("starts_at", end.toISOString()).in("status", ["pending", "confirmed"]).order("starts_at"),
      supabase.from("master_tasks").select("id,title,due_at,is_done").eq("master_id", auth.user.id).eq("is_done", false).order("due_at").limit(20),
    ]);
    if (bookingError) Alert.alert("Не удалось загрузить записи", bookingError.message);
    if (taskError) Alert.alert("Не удалось загрузить задачи", taskError.message);
    setTodayBookings(bookingRows || []); setTasks(taskRows || []); setLoadingDay(false);
  }, []);

  const loadAdminQueue = useCallback(async () => {
    setLoadingAdmin(true);
    const [{ data: reports, error: reportsError }, { data: tickets, error: ticketsError }] = await Promise.all([
      supabase.from("hime_reports").select("id,status,target_type,reason,created_at").in("status", ["new", "in_review"]).order("created_at", { ascending: true }).limit(25),
      supabase.from("hime_support_tickets").select("id,status,category,subject,created_at").in("status", ["open", "waiting_for_user"]).order("created_at", { ascending: true }).limit(25),
    ]);
    if (reportsError) Alert.alert("Не удалось загрузить жалобы", reportsError.message);
    if (ticketsError) Alert.alert("Не удалось загрузить обращения", ticketsError.message);
    setAdminReports(reports || []); setAdminTickets(tickets || []); setLoadingAdmin(false);
  }, []);

  useEffect(() => {
    if (active === "smart-booking") void loadMasters();
    if (active === "master") void loadMasterDay();
    if (active === "admin" && isAdmin) void loadAdminQueue();
  }, [active, isAdmin, loadMasters, loadMasterDay, loadAdminQueue]);

  const generateMasterPlan = async () => {
    setBusy(true); setResult("");
    const summary = { bookings: todayBookings.map(x => ({ time: new Date(x.starts_at).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" }), status: x.status })), tasks: tasks.map(x => ({ title: x.title, due_at: x.due_at })) };
    try { setResult(await callAI("master", "Составь короткий план моего рабочего дня, расставь приоритеты и предложи, где оставить время на подготовку.", [], summary)); }
    catch { setResult(masterFallback(todayBookings, tasks)); }
    finally { setBusy(false); }
  };

  const choosePhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) { Alert.alert("Нужен доступ к фото", "Разреши доступ к галерее в настройках телефона."); return; }
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [4, 5], quality: 0.9 });
    if (!picked.canceled && picked.assets?.[0]) { setPhotoUri(picked.assets[0].uri); setPhotoMime(picked.assets[0].mimeType || "image/jpeg"); setPhotoCaption(""); setPhotoDetails(""); setResult(""); }
  };

  const makeCaption = async () => {
    if (!photoUri) return Alert.alert("Сначала выбери фото", "Добавь фотографию своей работы.");
    setPhotoBusy(true);
    try { setPhotoCaption(await callAI("photo-studio", "Напиши 3 короткие подписи для публикации фотографии маникюра. Описание мастера: " + photoDetails.trim() + ". Не выдумывай детали дизайна, которых я не описал. Стиль: премиальный, без хештег-спама.", [], { note: photoDetails.trim() })); }
    catch { setPhotoCaption(captionFallback(photoDetails)); }
    finally { setPhotoBusy(false); }
  };

  const publishPhoto = async () => {
    if (!photoUri) return Alert.alert("Нет фото", "Сначала выбери работу.");
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return Alert.alert("Нужен вход", "Войди в аккаунт мастера.");
    setPhotoBusy(true);
    try {
      const response = await fetch(photoUri);
      const blob = await response.blob();
      const extension = photoMime.split("/")[1]?.replace("jpeg", "jpg") || "jpg";
      const path = auth.user.id + "/portfolio-" + Date.now() + "." + extension;
      const { error: uploadError } = await supabase.storage.from("hime-portfolio").upload(path, blob, { contentType: photoMime });
      if (uploadError) throw uploadError;
      const { data: prefs } = await supabase.from("user_preferences").select("is_portfolio_public").eq("user_id", auth.user.id).maybeSingle();
      const { error: insertError } = await supabase.from("portfolio_items").insert({ master_id: auth.user.id, media_path: path, media_type: "image", caption: photoCaption.trim(), is_public: prefs?.is_portfolio_public !== false });
      if (insertError) { await supabase.storage.from("hime-portfolio").remove([path]); throw insertError; }
      Alert.alert("Фото опубликовано", "Работа добавлена в твоё портфолио HIME STUDIO.");
      setPhotoUri(null); setPhotoCaption(""); setPhotoDetails("");
    } catch (error: any) { Alert.alert("Не удалось опубликовать фото", error?.message || "Попробуй ещё раз."); }
    finally { setPhotoBusy(false); }
  };

  const generateAdminBrief = async () => {
    setBusy(true); setResult("");
    const context = {
      openReports: adminReports.map(x => ({ type: x.target_type, reason: x.reason, status: x.status })),
      openTickets: adminTickets.map(x => ({ category: x.category, subject: x.subject, status: x.status })),
    };
    try { setResult(await callAI("admin", "Сделай краткую сводку очереди, сгруппируй темы и предложи порядок ручной проверки. Не принимай решений о блокировках, удалении или отклонении жалоб.", [], context)); }
    catch { setResult("ОЧЕРЕДЬ ДЛЯ РУЧНОЙ ПРОВЕРКИ\n\nЖалобы: " + adminReports.length + ". Обращения поддержки: " + adminTickets.length + ".\n\nСначала проверь новые жалобы, затем обращения с самым ранним временем создания. Никакие действия не выполняются автоматически."); }
    finally { setBusy(false); }
  };

  const visibleModules = useMemo(() => modules.filter(item => item.roles.includes(role) || (isAdmin && item.roles.includes("admin"))), [role, isAdmin]);
  const openModule = (id: ModuleId) => { setActive(id); setResult(""); setPrompt(""); };
  const goBack = () => { setActive(null); setResult(""); };
  const current = modules.find(x => x.id === active);

  return (
    <View style={s.root}>
      {active ? (
        <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled">
          <TouchableOpacity style={s.back} onPress={goBack}><Text style={s.backText}>‹  Все AI-инструменты</Text></TouchableOpacity>
          <View style={s.brandRow}><HimeMonogram size={38} /><View style={{ flex: 1 }}><Text style={s.wordmark}>HIME</Text><Text style={s.brandSub}>STUDIO / INTELLIGENCE</Text></View><View style={s.beta}><Text style={s.betaText}>AI BETA</Text></View></View>
          <Text style={s.eyebrow}>{current?.title}</Text>
          <Heading>{current?.subtitle || "HIME AI"}</Heading>
          <Text style={s.description}>{current?.description}</Text>

          {active === "assistant" && <>
            <View style={s.assistantHero}>
              <View style={s.assistantMascot}><HeroMascot height={116}/></View>
              <View style={s.assistantHeroCopy}>
                <Text style={s.assistantHeroKicker}>HIME PERSONAL CONCIERGE</Text>
                <Text style={s.assistantHeroTitle}>Твой beauty-помощник</Text>
                <Text style={s.assistantHeroText}>Подскажу по дизайну, услугам и выбору мастера.</Text>
              </View>
            </View>
            {messages.length === 1 && <View style={s.quickPrompts}>
              <Text style={s.label}>БЫСТРЫЙ СТАРТ</Text>
              <View style={s.chips}>
                <Chip title="Идеи маникюра" active={false} onPress={()=>setPrompt("Подбери мне идеи маникюра в бордовых оттенках.")}/>
                <Chip title="Найти мастера" active={false} onPress={()=>setPrompt("Помоги выбрать мастера и записаться.")}/>
                <Chip title="Уход за ногтями" active={false} onPress={()=>setPrompt("Дай советы по уходу за ногтями.")}/>
              </View>
            </View>}
            <View style={s.chatArea}>
              {messages.map((item, index) => <View key={index} style={[s.bubble, item.role === "user" ? s.userBubble : s.aiBubble]}><Text style={s.bubbleText}>{item.content}</Text></View>)}
              {busy && <View style={s.loadingRow}><ActivityIndicator color={palette.gold} /><Text style={s.small}>HIME готовит ответ…</Text></View>}
            </View>
            <View style={s.inputCard}><TextInput value={prompt} onChangeText={setPrompt} placeholder="Напиши сообщение…" placeholderTextColor="#9B8B91" style={s.chatInput} multiline/><TouchableOpacity disabled={busy || !prompt.trim()} onPress={sendMessage} style={s.send}><PremiumIcon name="arrow-right" size={18} color={palette.bg}/></TouchableOpacity></View>
            <Text style={s.disclaimer}>Ответы формируются серверной AI-моделью после её подключения.</Text>
          </>}

          {active === "nail-advisor" && <>
            <Text style={s.label}>ФОРМА</Text><View style={s.chips}>{["Миндаль","Овал","Мягкий квадрат","Круглая"].map(x=><Chip key={x} title={x} active={shape===x} onPress={()=>setShape(x)}/>)}</View>
            <Text style={s.label}>ДЛИНА</Text><View style={s.chips}>{["Короткая","Средняя","Длинная"].map(x=><Chip key={x} title={x} active={length===x} onPress={()=>setLength(x)}/>)}</View>
            <Text style={s.label}>ПАЛИТРА</Text><View style={s.chips}>{["Молочный","Нюд","Бордовый","Красный","Пастель","Тёмный"].map(x=><Chip key={x} title={x} active={color===x} onPress={()=>setColor(x)}/>)}</View>
            <Text style={s.label}>ПОВОД</Text><View style={s.chips}>{["На каждый день","Праздник","Офис","Свадьба","Отпуск"].map(x=><Chip key={x} title={x} active={occasion===x} onPress={()=>setOccasion(x)}/>)}</View>
            <Action title={busy ? "Подбираю…" : "Подобрать дизайн"} onPress={()=>{void getNailAdvice();}} disabled={busy}/>
            {!!result && <View style={s.resultCard}><Text style={s.resultTitle}>ТВОЯ ПОДБОРКА</Text><Text style={s.resultText}>{result}</Text></View>}
          </>}

          {active === "smart-booking" && <>
            <Text style={s.label}>ГОРОД</Text><TextInput value={city} onChangeText={setCity} placeholder="Введи город" placeholderTextColor="#9B8B91" style={s.input}/>
            <Text style={s.label}>УСЛУГА</Text><View style={s.chips}>{["Маникюр","Покрытие","Укрепление","Педикюр","Дизайн"].map(x=><Chip key={x} title={x} active={service===x} onPress={()=>setService(x)}/>)}</View>
            <View style={s.sectionHead}><Text style={s.sectionTitle}>МАСТЕРА HIME</Text><Text style={s.small}>{masters.filter(m=>(!city.trim() || m.city.toLowerCase().includes(city.trim().toLowerCase())) && m.services.some(x=>x.toLowerCase().includes(service.toLowerCase()))).length} профилей</Text></View>
            {loadingMasters ? <ActivityIndicator color={palette.gold}/> : masters.filter(m=>(!city.trim() || m.city.toLowerCase().includes(city.trim().toLowerCase())) && m.services.some(x=>x.toLowerCase().includes(service.toLowerCase()))).map(m=><View key={m.user_id} style={s.masterCard}><Text style={s.masterName}>{m.display_name}</Text><Text style={s.small}>{m.services.length ? m.services.join(" · ") : "Услуги уточняются"}</Text>{!!m.bio && <Text style={s.small}>{m.bio}</Text>}</View>)}
            {!loadingMasters && masters.length===0 && <Text style={s.small}>Пока нет опубликованных мастеров. Каталог обновится после появления профилей.</Text>}
            <Action title="Открыть каталог и выбрать время" onPress={onNavigateToMasters}/>
            <Text style={s.disclaimer}>Свободное время подтверждается в календаре мастера. HIME не создаёт запись без твоего подтверждения.</Text>
          </>}

          {active === "master" && <>
            <View style={s.statsRow}><View style={s.stat}><Text style={s.statValue}>{todayBookings.length}</Text><Text style={s.statLabel}>ЗАПИСЕЙ СЕГОДНЯ</Text></View><View style={s.stat}><Text style={s.statValue}>{tasks.length}</Text><Text style={s.statLabel}>АКТИВНЫХ ЗАДАЧ</Text></View></View>
            <Text style={s.label}>РАСПИСАНИЕ НА СЕГОДНЯ</Text>
            {loadingDay ? <ActivityIndicator color={palette.gold}/> : todayBookings.length ? todayBookings.map(row=><View key={row.id} style={s.masterCard}><Text style={s.masterName}>{new Date(row.starts_at).toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"})} · {row.status==="confirmed"?"Подтверждена":row.status==="pending"?"Ожидает подтверждения":row.status}</Text></View>) : <Text style={s.small}>На сегодня записей нет.</Text>}
            <Text style={s.label}>МОИ ЗАДАЧИ</Text>
            {tasks.length ? tasks.map(row=><View key={row.id} style={s.masterCard}><Text style={s.masterName}>{row.title}</Text>{!!row.due_at && <Text style={s.small}>{new Date(row.due_at).toLocaleString("ru-RU")}</Text>}</View>) : <Text style={s.small}>Активных задач нет.</Text>}
            <Action title={busy ? "Составляю план…" : "Составить план дня с AI"} onPress={()=>{void generateMasterPlan();}} disabled={busy || loadingDay}/>
            {!!result && <View style={s.resultCard}><Text style={s.resultTitle}>ПЛАН HIME AI</Text><Text style={s.resultText}>{result}</Text></View>}
            <Action title="Открыть кабинет мастера" secondary onPress={onNavigateToWorkspace}/>
          </>}

          {active === "admin" && isAdmin && <>
            <View style={s.statsRow}>
              <View style={s.stat}><Text style={s.statValue}>{adminReports.length}</Text><Text style={s.statLabel}>ОТКРЫТЫХ ЖАЛОБ</Text></View>
              <View style={s.stat}><Text style={s.statValue}>{adminTickets.length}</Text><Text style={s.statLabel}>ОБРАЩЕНИЙ</Text></View>
            </View>
            <Text style={s.label}>ОЧЕРЕДЬ МОДЕРАЦИИ</Text>
            {loadingAdmin ? <ActivityIndicator color={palette.gold}/> : adminReports.length ? adminReports.slice(0,8).map(row=><View key={row.id} style={s.masterCard}><Text style={s.masterName}>{row.target_type} · {row.status==="new"?"Новая":"На проверке"}</Text><Text style={s.small}>{row.reason}</Text></View>) : <Text style={s.small}>Новых жалоб нет.</Text>}
            <Text style={s.label}>ПОДДЕРЖКА</Text>
            {adminTickets.length ? adminTickets.slice(0,8).map(row=><View key={row.id} style={s.masterCard}><Text style={s.masterName}>{row.subject}</Text><Text style={s.small}>{row.category} · {row.status==="open"?"Открыто":"Ожидает пользователя"}</Text></View>) : <Text style={s.small}>Открытых обращений нет.</Text>}
            <Action title={busy ? "Готовлю сводку…" : "Сводка очереди с AI"} onPress={()=>{void generateAdminBrief();}} disabled={busy || loadingAdmin}/>
            {!!result && <View style={s.resultCard}><Text style={s.resultTitle}>AI ADMIN BRIEF</Text><Text style={s.resultText}>{result}</Text></View>}
            <Action title="Открыть админ-панель" secondary onPress={onNavigateToAdmin}/>
            <Text style={s.disclaimer}>AI только группирует информацию и предлагает приоритеты. Блокировки, удаление и решения по жалобам подтверждает администратор.</Text>
          </>}
          {active === "photo-studio" && <>
            <TouchableOpacity onPress={()=>{void choosePhoto();}} style={s.uploadArea}>
              {photoUri ? <Image source={{uri:photoUri}} style={s.photoPreview} resizeMode="cover"/> : <><PremiumIcon name="sparkle" size={34} color={palette.gold}/><Text style={s.uploadTitle}>Добавь фото своей работы</Text><Text style={s.small}>JPG · PNG · WEBP</Text></>}
            </TouchableOpacity>
            <Text style={s.label}>ОПИШИ ДИЗАЙН</Text><TextInput value={photoDetails} onChangeText={setPhotoDetails} placeholder="Например: молочная база, тонкий френч, жемчужный акцент" placeholderTextColor="#9B8B91" style={s.input}/>
            <Text style={s.label}>ПОДПИСЬ К РАБОТЕ</Text><TextInput value={photoCaption} onChangeText={setPhotoCaption} multiline placeholder="Добавь детали дизайна или сгенерируй подпись…" placeholderTextColor="#9B8B91" style={[s.input,s.multiline]}/>
            <Action title={photoBusy ? "Обрабатываю…" : "Сгенерировать подпись"} secondary onPress={()=>{void makeCaption();}} disabled={photoBusy || !photoUri}/>
            <Action title={photoBusy ? "Сохраняю…" : "Опубликовать в портфолио"} onPress={()=>{void publishPhoto();}} disabled={photoBusy || !photoUri}/>
            <Text style={s.disclaimer}>Фото сохраняется в твоё портфолио. AI не меняет сам дизайн ногтей и не подменяет исходную работу.</Text>
          </>}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={s.container}>
          <View style={s.brandRow}><HimeMonogram size={42}/><View style={{flex:1}}><Text style={s.wordmark}>HIME</Text><Text style={s.brandSub}>STUDIO / INTELLIGENCE</Text></View><View style={s.beta}><Text style={s.betaText}>AI HUB</Text></View></View>
          <Text style={s.eyebrow}>YOUR PERSONAL BEAUTY CONCIERGE</Text>
          <Text style={s.heroTitle}>HIME{"\n"}INTELLIGENCE</Text>
          <Text style={s.description}>Персональные инструменты для клиентов и мастеров.</Text>
          <View style={s.heroCard}><Text style={s.heroCardTitle}>Технологии красоты</Text><Text style={s.heroCardText}>Выбери помощника. У каждого своя задача и отдельный рабочий экран.</Text></View>
          <View style={s.sectionHead}><Text style={s.sectionTitle}>ТВОИ AI-ПОМОЩНИКИ</Text><Text style={s.small}>{visibleModules.length} модулей</Text></View>
          {visibleModules.map((item,index)=><TouchableOpacity key={item.id} activeOpacity={0.82} style={s.moduleCard} onPress={()=>openModule(item.id)}>
            <View style={s.moduleTop}><View style={s.moduleNumber}><Text style={s.moduleNumberText}>0{index+1}</Text></View><PremiumIcon name={item.icon} size={22} color={palette.gold}/></View>
            <Text style={s.moduleTitle}>{item.title}</Text><Text style={s.moduleSubtitle}>{item.subtitle}</Text><Text style={s.moduleDescription}>{item.description}</Text>
            <View style={s.moduleFooter}><Text style={s.moduleOpen}>ОТКРЫТЬ ПОМОЩНИКА</Text><PremiumIcon name="chevron-right" size={15} color={palette.gold}/></View>
          </TouchableOpacity>)}
          <Text style={s.disclaimer}>AI-ответы требуют активного серверного провайдера. Остальные функции используют реальные данные HIME STUDIO.</Text>
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.bg },
  container: { padding: 20, paddingBottom: 34 },
  brandRow: { flexDirection: "row", alignItems: "center", marginBottom: 26 },
  wordmark: { color: palette.cream, fontSize: 24, fontFamily: "Georgia", letterSpacing: 1.2 },
  brandSub: { color: palette.gold, fontSize: 8, fontWeight: "800", letterSpacing: 1.7, marginTop: 3 },
  beta: { backgroundColor: palette.panel2, borderWidth: 1, borderColor: "#432331", borderRadius: 16, paddingHorizontal: 11, paddingVertical: 7 },
  betaText: { color: palette.gold, fontSize: 8, fontWeight: "800", letterSpacing: 1 },
  eyebrow: { color: palette.gold, fontSize: 9, fontWeight: "800", letterSpacing: 1.7, marginBottom: 9 },
  heroTitle: { color: palette.cream, fontSize: 39, lineHeight: 43, fontFamily: "Georgia" },
  heading: { color: palette.cream, fontSize: 28, lineHeight: 34, fontFamily: "Georgia", marginTop: 4 },
  description: { color: palette.muted, fontSize: 12, lineHeight: 19, marginTop: 10, marginBottom: 20 },
  heroCard: { backgroundColor: palette.panel2, borderWidth: 1, borderColor: "#432331", borderRadius: 16, padding: 17, marginBottom: 26 },
  heroCardTitle: { color: palette.gold, fontSize: 14, fontWeight: "800" },
  heroCardText: { color: palette.muted, fontSize: 11, lineHeight: 17, marginTop: 7 },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12, marginTop: 8 },
  sectionTitle: { color: palette.gold, fontSize: 10, fontWeight: "800", letterSpacing: 1.4 },
  moduleCard: { backgroundColor: palette.panel, borderWidth: 1, borderColor: palette.line, borderRadius: 15, padding: 16, marginBottom: 12 },
  moduleTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  moduleNumber: { width: 30, height: 24, borderRadius: 12, backgroundColor: palette.panel2, alignItems: "center", justifyContent: "center" },
  moduleNumberText: { color: palette.gold, fontSize: 9, fontWeight: "800" },
  moduleTitle: { color: palette.cream, fontSize: 11, fontWeight: "800", letterSpacing: 0.3 },
  moduleSubtitle: { color: palette.cream, fontSize: 15, fontWeight: "700", marginTop: 7 },
  moduleDescription: { color: palette.muted, fontSize: 11, lineHeight: 17, marginTop: 5 },
  moduleFooter: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 14 },
  moduleOpen: { color: palette.gold, fontSize: 8, fontWeight: "800", letterSpacing: 1 },
  back: { alignSelf: "flex-start", marginBottom: 20, paddingVertical: 5 },
  backText: { color: palette.gold, fontSize: 12, fontWeight: "700" },
  label: { color: palette.gold, fontSize: 9, fontWeight: "800", letterSpacing: 1.3, marginTop: 18, marginBottom: 9 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderWidth: 1, borderColor: "#432331", borderRadius: 18, paddingHorizontal: 13, paddingVertical: 9, marginBottom: 7, backgroundColor: palette.panel },
  chipActive: { backgroundColor: palette.burgundy, borderColor: palette.burgundy },
  chipText: { color: palette.muted, fontSize: 11 },
  chipTextActive: { color: "#FFFFFF", fontWeight: "700" },
  button: { backgroundColor: palette.burgundy, borderRadius: 12, padding: 15, alignItems: "center", marginTop: 13 },
  secondary: { backgroundColor: palette.panel2, borderWidth: 1, borderColor: "#432331" },
  disabled: { opacity: 0.5 },
  buttonText: { color: "#FFFFFF", fontSize: 13, fontWeight: "800" },
  secondaryText: { color: palette.gold },
  resultCard: { backgroundColor: palette.panel2, borderWidth: 1, borderColor: "#432331", borderRadius: 14, padding: 16, marginTop: 15 },
  resultTitle: { color: palette.gold, fontSize: 9, fontWeight: "800", letterSpacing: 1.4, marginBottom: 9 },
  resultText: { color: palette.cream, fontSize: 12, lineHeight: 19 },
  input: { backgroundColor: palette.panel, borderWidth: 1, borderColor: palette.line, borderRadius: 11, padding: 13, color: palette.cream, fontSize: 13 },
  multiline: { minHeight: 90, textAlignVertical: "top" },
  assistantHero: { flexDirection: "row", alignItems: "center", backgroundColor: palette.panel2, borderWidth: 1, borderColor: "#5A3542", borderRadius: 18, padding: 10, marginTop: 6, marginBottom: 8, overflow: "hidden" },
  assistantMascot: { width: 116, height: 116, justifyContent: "center", overflow: "hidden" },
  assistantHeroCopy: { flex: 1, paddingLeft: 8 },
  assistantHeroKicker: { color: palette.gold, fontSize: 7, fontWeight: "800", letterSpacing: 1.1, marginBottom: 7 },
  assistantHeroTitle: { color: palette.cream, fontSize: 16, fontWeight: "700", lineHeight: 20 },
  assistantHeroText: { color: palette.muted, fontSize: 10, lineHeight: 15, marginTop: 6 },
  quickPrompts: { backgroundColor: palette.panel, borderRadius: 14, padding: 12, borderWidth: 1, borderColor: palette.line, marginTop: 8 },
  chatArea: { minHeight: 250, paddingVertical: 12, gap: 12 },
  bubble: { maxWidth: "88%", borderRadius: 15, padding: 13 },
  aiBubble: { alignSelf: "flex-start", backgroundColor: palette.panel2, borderWidth: 1, borderColor: palette.line },
  userBubble: { alignSelf: "flex-end", backgroundColor: palette.burgundy },
  bubbleText: { color: palette.cream, fontSize: 12, lineHeight: 18 },
  loadingRow: { flexDirection: "row", gap: 9, alignItems: "center" },
  inputCard: { flexDirection: "row", alignItems: "center", backgroundColor: palette.panel, borderWidth: 1, borderColor: palette.line, borderRadius: 18, padding: 10, gap: 8 },
  chatInput: { flex: 1, minHeight: 42, maxHeight: 110, color: palette.cream, fontSize: 13, paddingHorizontal: 6 },
  send: { width: 38, height: 38, borderRadius: 19, backgroundColor: palette.gold, alignItems: "center", justifyContent: "center" },
  disclaimer: { color: "#77656C", fontSize: 8, lineHeight: 13, textAlign: "center", letterSpacing: 0.5, marginTop: 20 },
  masterCard: { backgroundColor: palette.panel, borderWidth: 1, borderColor: palette.line, borderRadius: 12, padding: 13, marginBottom: 9 },
  masterName: { color: palette.cream, fontSize: 12, fontWeight: "700" },
  statsRow: { flexDirection: "row", gap: 10, marginTop: 14 },
  stat: { flex: 1, backgroundColor: palette.panel2, borderRadius: 13, padding: 14, borderWidth: 1, borderColor: "#432331" },
  statValue: { color: palette.gold, fontSize: 25, fontFamily: "Georgia" },
  statLabel: { color: palette.muted, fontSize: 8, fontWeight: "800", marginTop: 4 },
  uploadArea: { height: 230, backgroundColor: palette.panel, borderRadius: 15, borderWidth: 1, borderColor: palette.line, borderStyle: "dashed", alignItems: "center", justifyContent: "center", overflow: "hidden", marginTop: 8 },
  uploadTitle: { color: palette.cream, fontSize: 13, fontWeight: "700", marginTop: 12 },
  photoPreview: { width: "100%", height: "100%" },
  small: { color: palette.muted, fontSize: 10, lineHeight: 15, marginTop: 5 },
});
