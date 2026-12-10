import React, { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import HimeMonogram from "./HimeMonogram";
import PremiumIcon from "./PremiumIcon";

type Role = "client" | "master";
type ModuleItem = { id: string; title: string; subtitle: string; description: string; icon: "sparkle" | "calendar" | "briefcase" | "user" };

const clientModules: ModuleItem[] = [
  { id: "nail-advisor", title: "AI NAIL ADVISOR", subtitle: "Найди свой стиль", description: "Подбор формы, длины и оттенка по твоим пожеланиям.", icon: "sparkle" },
  { id: "smart-booking", title: "SMART BOOKING", subtitle: "Запись без поиска", description: "Подбор мастера и свободного времени.", icon: "calendar" },
  { id: "assistant", title: "HIME AI ASSISTANT", subtitle: "Твой beauty-консультант", description: "Ответы на вопросы и помощь с выбором услуги.", icon: "user" },
  { id: "photo-studio", title: "AI PHOTO STUDIO", subtitle: "Красивое портфолио", description: "Подготовка фото работ без изменения результата маникюра.", icon: "sparkle" },
];

const masterModules: ModuleItem[] = [
  { id: "master-assistant", title: "AI MASTER", subtitle: "Помощник мастера", description: "Сводка дня, клиенты и подготовка ответов.", icon: "briefcase" },
  { id: "photo-studio", title: "AI PHOTO STUDIO", subtitle: "Фото для портфолио", description: "Свет, фон и оформление реальных работ.", icon: "sparkle" },
  { id: "smart-booking", title: "SMART BOOKING", subtitle: "Умное расписание", description: "Свободные окна и организация записей.", icon: "calendar" },
  { id: "analytics", title: "AI ANALYTICS", subtitle: "Показатели студии", description: "Загрузка, повторные визиты и динамика выручки.", icon: "user" },
];

export default function HimeIntelligenceScreen({ role }: { role: Role }) {
  const [prompt, setPrompt] = useState("");
  const modules = role === "master" ? masterModules : clientModules;
  const openModule = (item: ModuleItem) => Alert.alert(item.title, "Этот модуль уже включён в структуру HIME STUDIO. Подключение ИИ-модели и проверка данных будут следующим этапом. Сейчас запросы не отправляются.");
  const submitPrompt = () => {
    if (!prompt.trim()) {
      Alert.alert("HIME AI", "Напиши, с чем нужна помощь.");
      return;
    }
    Alert.alert("HIME AI · Предпросмотр", "Интерфейс готов. ИИ-ответы появятся после подключения защищённого серверного API. Твой текст пока не отправлялся.");
  };

  return (
    <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled">
      <View style={s.brandRow}>
        <HimeMonogram size={48} />
        <View style={s.brandCopy}>
          <Text style={s.wordmark}>HIME</Text>
          <Text style={s.brandSub}>STUDIO / INTELLIGENCE</Text>
        </View>
        <View style={s.betaPill}><Text style={s.betaText}>AI HUB · BETA</Text></View>
      </View>
      <Text style={s.eyebrow}>YOUR PERSONAL BEAUTY CONCIERGE</Text>
      <Text style={s.heroTitle}>HIME{"\n"}INTELLIGENCE</Text>
      <Text style={s.heroCopy}>Умные рекомендации, подбор мастера и инструменты для твоей beauty-рутины.</Text>
      <View style={s.promptCard}>
        <Text style={s.cardEyebrow}>СПРОСИ HIME AI</Text>
        <TextInput value={prompt} onChangeText={setPrompt} onSubmitEditing={submitPrompt} returnKeyType="send" placeholder={role === "master" ? "Например: помоги спланировать день" : "Например: какой маникюр мне подойдёт?"} placeholderTextColor="#9B8B91" style={s.promptInput} multiline />
        <TouchableOpacity activeOpacity={0.8} style={s.sendButton} onPress={submitPrompt}><PremiumIcon name="arrow-right" size={18} color="#090709" /></TouchableOpacity>
      </View>
      <View style={s.sectionHead}><Text style={s.sectionTitle}>ИНСТРУМЕНТЫ</Text><Text style={s.sectionMeta}>01 — 04</Text></View>
      <View style={s.grid}>
        {modules.map((item, index) => (
          <TouchableOpacity key={item.id} activeOpacity={0.82} style={s.moduleCard} onPress={() => openModule(item)}>
            <View style={s.moduleTop}><Text style={s.moduleNumber}>0{index + 1}</Text><PremiumIcon name={item.icon} size={19} color="#C2A373" /></View>
            <Text style={s.moduleTitle}>{item.title}</Text>
            <Text style={s.moduleSubtitle}>{item.subtitle}</Text>
            <Text style={s.moduleDescription}>{item.description}</Text>
            <Text style={s.moduleStatus}>ГОТОВИТСЯ К ПОДКЛЮЧЕНИЮ</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={s.notice}><Text style={s.noticeTitle}>HIME PREMIUM</Text><Text style={s.noticeCopy}>Расширенные AI-возможности появятся после запуска основных модулей.</Text></View>
      <Text style={s.disclaimer}>ПРЕДПРОСМОТР · ИИ-МОДЕЛЬ ПОКА НЕ ПОДКЛЮЧЕНА</Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { padding: 20, paddingBottom: 42, backgroundColor: "#090709" },
  brandRow: { flexDirection: "row", alignItems: "center", marginBottom: 28 },
  brandCopy: { marginLeft: 10, flex: 1 },
  wordmark: { color: "#F5F0EB", fontSize: 24, fontFamily: "Georgia", letterSpacing: 1.2 },
  brandSub: { color: "#C2A373", fontSize: 8, fontWeight: "800", letterSpacing: 1.7, marginTop: 3 },
  betaPill: { backgroundColor: "#211319", borderWidth: 1, borderColor: "#432331", borderRadius: 16, paddingHorizontal: 10, paddingVertical: 7 },
  betaText: { color: "#C2A373", fontSize: 8, fontWeight: "800", letterSpacing: 0.6 },
  eyebrow: { color: "#C2A373", fontSize: 9, fontWeight: "800", letterSpacing: 1.7, marginBottom: 10 },
  heroTitle: { color: "#F5F0EB", fontSize: 39, lineHeight: 42, fontFamily: "Georgia" },
  heroCopy: { color: "#A89AA0", fontSize: 12, lineHeight: 19, marginTop: 12, marginBottom: 22, maxWidth: 320 },
  promptCard: { backgroundColor: "#171113", borderWidth: 1, borderColor: "#38232B", borderRadius: 17, padding: 16, minHeight: 116 },
  cardEyebrow: { color: "#C2A373", fontSize: 9, fontWeight: "800", letterSpacing: 1.4 },
  promptInput: { color: "#F5F0EB", fontSize: 13, lineHeight: 19, padding: 0, paddingRight: 48, minHeight: 46, marginTop: 12, textAlignVertical: "top" },
  sendButton: { position: "absolute", right: 15, bottom: 15, width: 34, height: 34, borderRadius: 17, backgroundColor: "#C2A373", alignItems: "center", justifyContent: "center" },
  sectionHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 28, marginBottom: 13 },
  sectionTitle: { color: "#C2A373", fontSize: 10, fontWeight: "800", letterSpacing: 1.8 },
  sectionMeta: { color: "#77656C", fontSize: 9, letterSpacing: 1 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  moduleCard: { width: "48.5%", minHeight: 174, backgroundColor: "#171113", borderWidth: 1, borderColor: "#38232B", borderRadius: 14, padding: 13, marginBottom: 11 },
  moduleTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 13 },
  moduleNumber: { color: "#C2A373", fontSize: 9, fontWeight: "800", letterSpacing: 1 },
  moduleTitle: { color: "#F5F0EB", fontSize: 10, fontWeight: "800", letterSpacing: 0.2 },
  moduleSubtitle: { color: "#F5F0EB", fontSize: 12, fontWeight: "700", marginTop: 8 },
  moduleDescription: { color: "#A89AA0", fontSize: 10, lineHeight: 15, marginTop: 6, flex: 1 },
  moduleStatus: { color: "#B77A8D", fontSize: 7, fontWeight: "800", letterSpacing: 0.3, marginTop: 12 },
  notice: { backgroundColor: "#211319", borderWidth: 1, borderColor: "#432331", borderRadius: 13, padding: 15, marginTop: 8 },
  noticeTitle: { color: "#C2A373", fontSize: 9, fontWeight: "800", letterSpacing: 1.3 },
  noticeCopy: { color: "#A89AA0", fontSize: 10, lineHeight: 16, marginTop: 7 },
  disclaimer: { color: "#77656C", fontSize: 8, textAlign: "center", letterSpacing: 1, marginTop: 20 }
});
