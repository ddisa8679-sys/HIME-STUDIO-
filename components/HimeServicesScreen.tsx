import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { supabase } from "../lib/supabase";

type Props = { role: "client" | "master"; onNavigateToWorkspace: () => void };
type Conversation = { id: string; client_id: string; master_id: string; last_message_at: string; peerName?: string; lastText?: string };
type Message = { id: string; sender_id: string; body: string; created_at: string };

const bg="#090709", panel="#151014", line="#432331", gold="#D7A6B6", text="#F5EDF0", muted="#A89AA0", wine="#7A263F";
const stamp=(v:string)=>new Date(v).toLocaleString("ru-RU",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"});
function Action({title,onPress,sub}:{title:string;onPress:()=>void;sub?:string}){return <TouchableOpacity style={s.action} onPress={onPress}><Text style={s.actionTitle}>{title}</Text>{!!sub&&<Text style={s.sub}>{sub}</Text>}<Text style={s.arrow}>›</Text></TouchableOpacity>}
export default function HimeServicesScreen({role,onNavigateToWorkspace}:Props){
 const [section,setSection]=useState<"home"|"inbox"|"thread"|"notifications"|"rewards"|"analytics">("home");
 const [userId,setUserId]=useState("");
 const [loading,setLoading]=useState(false);
 const [conversations,setConversations]=useState<Conversation[]>([]);
 const [active,setActive]=useState<Conversation|null>(null);
 const [messages,setMessages]=useState<Message[]>([]);
 const [draft,setDraft]=useState("");
 const [notifications,setNotifications]=useState<any[]>([]);
 const [points,setPoints]=useState<any[]>([]);
 const [masters,setMasters]=useState<any[]>([]);
 const [stats,setStats]=useState({total:0,completed:0,pending:0,reviews:0});

 const loadUser=useCallback(async()=>{const {data}=await supabase.auth.getUser();setUserId(data.user?.id||"");return data.user?.id||"";},[]);
 const loadConversations=useCallback(async(uid?:string)=>{
  const id=uid||userId;if(!id)return;
  setLoading(true);
  const {data,error}=await supabase.from("hime_conversations").select("id,client_id,master_id,last_message_at").or("client_id.eq."+id+",master_id.eq."+id).order("last_message_at",{ascending:false});
  if(error){Alert.alert("Сообщения недоступны",error.message);setLoading(false);return;}
  const rows=(data||[]) as Conversation[];
  const peerIds=rows.map(x=>x.client_id===id?x.master_id:x.client_id);
  const [{data:profiles},{data:masterProfiles},{data:latest}] = await Promise.all([
   peerIds.length?supabase.from("profiles").select("user_id,full_name").in("user_id",peerIds):Promise.resolve({data:[] as any[]}),
   peerIds.length?supabase.from("master_profiles").select("user_id,display_name").in("user_id",peerIds):Promise.resolve({data:[] as any[]}),
   rows.length?supabase.from("hime_messages").select("conversation_id,body,created_at").in("conversation_id",rows.map(x=>x.id)).order("created_at",{ascending:false}):Promise.resolve({data:[] as any[]})
  ]);
  const names=new Map<string,string>();(profiles||[]).forEach(p=>names.set(p.user_id,p.full_name));(masterProfiles||[]).forEach(p=>names.set(p.user_id,p.display_name||names.get(p.user_id)||""));
  const last=new Map<string,any>();(latest||[]).forEach(m=>{if(!last.has(m.conversation_id))last.set(m.conversation_id,m);});
  setConversations(rows.map(x=>({...x,peerName:names.get(x.client_id===id?x.master_id:x.client_id)||"Пользователь HIME",lastText:last.get(x.id)?.body||"Начните общение"})));
  setLoading(false);
 },[userId]);
 const loadMessages=useCallback(async(c:Conversation)=>{
  setActive(c);setSection("thread");
  const {data,error}=await supabase.from("hime_messages").select("id,sender_id,body,created_at").eq("conversation_id",c.id).order("created_at",{ascending:true}).limit(150);
  if(error){Alert.alert("Не удалось открыть чат",error.message);return;}
  setMessages((data||[]) as Message[]);
  if(userId) await supabase.from("hime_messages").update({read_at:new Date().toISOString()}).eq("conversation_id",c.id).neq("sender_id",userId).is("read_at",null);
 },[userId]);
 const loadNotifications=useCallback(async(uid?:string)=>{
  const id=uid||userId;if(!id)return;
  const {data,error}=await supabase.from("notifications").select("id,kind,title,body,created_at,read_at").eq("user_id",id).order("created_at",{ascending:false}).limit(100);
  if(error){Alert.alert("Уведомления недоступны",error.message);return;}setNotifications(data||[]);
 },[userId]);
 const loadRewards=useCallback(async(uid?:string)=>{
  const id=uid||userId;if(!id)return;
  const {data,error}=await supabase.from("hime_reward_ledger").select("id,points,reason,created_at").eq("user_id",id).order("created_at",{ascending:false});
  if(error){Alert.alert("Бонусы пока недоступны",error.message);return;}setPoints(data||[]);
 },[userId]);
 useEffect(()=>{void(async()=>{const id=await loadUser();if(id){await Promise.all([loadConversations(id),loadNotifications(id),loadRewards(id)]);if(role==="client"){const {data}=await supabase.from("master_profiles").select("user_id,display_name").eq("is_visible",true).order("display_name");setMasters(data||[]);}else{const [{data:b},{data:r}]=await Promise.all([supabase.from("bookings").select("id,status").eq("master_id",id),supabase.from("reviews").select("rating").eq("master_id",id)]);setStats({total:b?.length||0,completed:(b||[]).filter(x=>x.status==="completed").length,pending:(b||[]).filter(x=>x.status==="pending").length,reviews:r?.length||0});}}})();},[role]);
 const startChat=async(masterId:string,name:string)=>{
  if(!userId)return;
  let {data,error}=await supabase.from("hime_conversations").select("id,client_id,master_id,last_message_at").eq("client_id",userId).eq("master_id",masterId).maybeSingle();
  if(!data&&!error){const created=await supabase.from("hime_conversations").insert({client_id:userId,master_id:masterId}).select("id,client_id,master_id,last_message_at").single();data=created.data;error=created.error;}
  if(error||!data){Alert.alert("Не удалось начать чат",error?.message||"Неизвестная ошибка");return;}
  const c={...data,peerName:name,lastText:"Начните общение"} as Conversation;await loadConversations();await loadMessages(c);
 };
 const send=async()=>{
  if(!active||!draft.trim()||!userId)return;
  const body=draft.trim();setDraft("");
  const {error}=await supabase.from("hime_messages").insert({conversation_id:active.id,sender_id:userId,body});
  if(error){setDraft(body);Alert.alert("Сообщение не отправлено",error.message);return;}
  await loadMessages(active);await loadConversations();
 };
 const markRead=async(id:string)=>{await supabase.from("notifications").update({read_at:new Date().toISOString()}).eq("id",id);setNotifications(old=>old.map(n=>n.id===id?{...n,read_at:new Date().toISOString()}:n));};
 const unread=notifications.filter(n=>!n.read_at).length;
 const totalPoints=points.reduce((sum,p)=>sum+Number(p.points||0),0);
 return <ScrollView style={s.wrap} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
  {section!=="home"&&<TouchableOpacity onPress={()=>setSection(section==="thread"?"inbox":"home")}><Text style={s.back}>‹ {section==="thread"?"Все диалоги":"Сервисы HIME"}</Text></TouchableOpacity>}
  {section==="home"&&<>
   <Text style={s.eyebrow}>HIME STUDIO · YOUR EVERYDAY BEAUTY</Text><Text style={s.title}>Сервисы HIME</Text><Text style={s.copy}>Всё важное для клиентов и мастеров в одном пространстве.</Text>
   <View style={s.hero}><Text style={s.heroKicker}>HIME REWARDS</Text><Text style={s.points}>{totalPoints} <Text style={s.pointsUnit}>баллов</Text></Text><Text style={s.heroText}>10 баллов за каждую завершённую запись. Это бонусы, не денежный баланс.</Text><TouchableOpacity onPress={()=>setSection("rewards")}><Text style={s.heroLink}>Мои бонусы ›</Text></TouchableOpacity></View>
   <Text style={s.section}>Общение и планы</Text>
   <Action title="💬 HIME Messenger" sub="Личные сообщения клиенту и мастеру" onPress={()=>{setSection("inbox");void loadConversations();}}/>
   <Action title={"🔔 Уведомления"+(unread?" · "+unread+" новых":"")} sub="Записи, изменения и важные события" onPress={()=>{setSection("notifications");void loadNotifications();}}/>
   <Action title="📅 Умный календарь" sub="Записи, свободное время и расписание" onPress={onNavigateToWorkspace}/>
   <Action title="⭐ Рейтинг и отзывы" sub="Отзывы после завершённых посещений" onPress={onNavigateToWorkspace}/>
   {role==="master"&&<><Text style={s.section}>Инструменты мастера</Text><Action title="📊 Моя статистика" sub="Записи, завершённые услуги и отзывы" onPress={()=>setSection("analytics")}/></>}
   <Text style={s.section}>Покупки и подарки</Text>
   <View style={s.soon}><Text style={s.soonTitle}>🎁 Подарочные сертификаты</Text><Text style={s.sub}>Подготовим выпуск и оплату после подключения платёжного провайдера.</Text></View>
   <View style={s.soon}><Text style={s.soonTitle}>🛍️ HIME Store</Text><Text style={s.sub}>Каталог товаров и безопасная оплата появятся отдельным этапом.</Text></View>
   <View style={s.soon}><Text style={s.soonTitle}>💳 Денежный кошелёк</Text><Text style={s.sub}>Не показываем фиктивный баланс. Реальные платежи подключим через платёжного партнёра.</Text></View>
  </>}
  {section==="inbox"&&<>
   <Text style={s.eyebrow}>PRIVATE BEAUTY MESSAGING</Text><Text style={s.title}>Сообщения</Text>
   {role==="client"&&masters.length>0&&<><Text style={s.section}>Написать мастеру</Text>{masters.slice(0,30).map(m=><TouchableOpacity key={m.user_id} style={s.masterRow} onPress={()=>void startChat(m.user_id,m.display_name||"Мастер HIME")}><Text style={s.masterName}>{m.display_name||"Мастер HIME"}</Text><Text style={s.arrow}>Написать ›</Text></TouchableOpacity>)}</>}
   <Text style={s.section}>Мои диалоги</Text>
   {loading?<ActivityIndicator color={gold}/>:conversations.length?conversations.map(c=><TouchableOpacity key={c.id} style={s.conversation} onPress={()=>void loadMessages(c)}><View style={{flex:1}}><Text style={s.masterName}>{c.peerName}</Text><Text style={s.sub} numberOfLines={1}>{c.lastText}</Text></View><Text style={s.time}>{stamp(c.last_message_at)}</Text></TouchableOpacity>):<Text style={s.empty}>Диалогов пока нет. Выбери мастера выше, чтобы начать общение.</Text>}
  </>}
  {section==="thread"&&active&&<>
   <Text style={s.eyebrow}>HIME MESSENGER</Text><Text style={s.title}>{active.peerName||"Диалог"}</Text>
   {messages.map(m=><View key={m.id} style={[s.message,m.sender_id===userId?s.mine:s.theirs]}><Text style={s.messageText}>{m.body}</Text><Text style={s.time}>{stamp(m.created_at)}</Text></View>)}
   {messages.length===0&&<Text style={s.empty}>Начни диалог. Общение доступно только участникам переписки.</Text>}
   <View style={s.composer}><TextInput value={draft} onChangeText={setDraft} placeholder="Сообщение..." placeholderTextColor={muted} style={s.input} multiline/><TouchableOpacity style={s.send} onPress={()=>void send()}><Text style={s.sendText}>↑</Text></TouchableOpacity></View>
  </>}
  {section==="notifications"&&<>
   <Text style={s.eyebrow}>YOUR UPDATES</Text><Text style={s.title}>Уведомления</Text>
   {notifications.length?notifications.map(n=><TouchableOpacity key={n.id} style={[s.notice,!n.read_at&&s.noticeUnread]} onPress={()=>{if(!n.read_at)void markRead(n.id);}}><Text style={s.masterName}>{n.title}</Text><Text style={s.sub}>{n.body}</Text><Text style={s.time}>{stamp(n.created_at)}{!n.read_at?" · Новое":""}</Text></TouchableOpacity>):<Text style={s.empty}>Пока нет уведомлений. Здесь появятся события по записям и аккаунту.</Text>}
  </>}
  {section==="rewards"&&<>
   <Text style={s.eyebrow}>HIME REWARDS CLUB</Text><Text style={s.title}>Мои бонусы</Text><View style={s.hero}><Text style={s.heroKicker}>ТВОЙ БАЛАНС БАЛЛОВ</Text><Text style={s.points}>{totalPoints} <Text style={s.pointsUnit}>баллов</Text></Text><Text style={s.heroText}>Начисление: 10 баллов за завершённую запись. Баллы пока не являются деньгами и не могут быть выведены.</Text></View>
   {points.length?points.map(p=><View key={p.id} style={s.notice}><Text style={s.masterName}>+{p.points} баллов</Text><Text style={s.sub}>{p.reason}</Text><Text style={s.time}>{stamp(p.created_at)}</Text></View>):<Text style={s.empty}>Пока нет начислений. Первые баллы появятся после завершённой записи.</Text>}
  </>}
  {section==="analytics"&&<>
   <Text style={s.eyebrow}>HIME PRO INSIGHTS</Text><Text style={s.title}>Статистика мастера</Text>
   <View style={s.statsGrid}><View style={s.stat}><Text style={s.statNum}>{stats.total}</Text><Text style={s.sub}>Всего записей</Text></View><View style={s.stat}><Text style={s.statNum}>{stats.completed}</Text><Text style={s.sub}>Завершено</Text></View><View style={s.stat}><Text style={s.statNum}>{stats.pending}</Text><Text style={s.sub}>Ожидают</Text></View><View style={s.stat}><Text style={s.statNum}>{stats.reviews}</Text><Text style={s.sub}>Отзывов</Text></View></View>
   <Text style={s.copy}>Данные загружаются из твоих записей и опубликованных отзывов. Финансовая выручка не рассчитывается, пока цена не привязана к записи.</Text>
  </>}
 </ScrollView>
}
const s=StyleSheet.create({
 wrap:{flex:1,backgroundColor:bg},content:{padding:17,paddingBottom:40},eyebrow:{color:gold,fontSize:9,fontWeight:"800",letterSpacing:1.8,marginTop:8},title:{color:text,fontSize:28,fontWeight:"700",fontFamily:"Georgia",marginTop:8,marginBottom:8},copy:{color:muted,fontSize:12,lineHeight:19,marginBottom:14},section:{color:text,fontSize:14,fontWeight:"800",marginTop:20,marginBottom:9},hero:{backgroundColor:"#35101E",borderRadius:18,padding:18,borderWidth:1,borderColor:"#6A2B43",marginVertical:8},heroKicker:{color:"#E8C9D2",fontSize:9,fontWeight:"800",letterSpacing:1.7},points:{color:"#FFF5F6",fontSize:34,fontWeight:"800",marginTop:7},pointsUnit:{fontSize:13,color:"#E8C9D2"},heroText:{color:"#F0DDE2",fontSize:11,lineHeight:17,marginTop:6},heroLink:{color:"#F2C6D2",fontSize:12,fontWeight:"800",marginTop:12},action:{backgroundColor:panel,borderWidth:1,borderColor:line,borderRadius:14,padding:15,marginBottom:9},actionTitle:{color:text,fontSize:13,fontWeight:"700"},sub:{color:muted,fontSize:11,lineHeight:16,marginTop:5},arrow:{color:gold,fontSize:15,fontWeight:"800",marginTop:7},soon:{backgroundColor:"#100D0F",borderWidth:1,borderColor:"#2A2025",borderRadius:13,padding:14,marginBottom:8},soonTitle:{color:"#C9B9C0",fontSize:12,fontWeight:"700"},back:{color:gold,fontSize:12,fontWeight:"700",marginVertical:10},masterRow:{backgroundColor:panel,borderColor:line,borderWidth:1,borderRadius:12,padding:13,marginBottom:7,flexDirection:"row",alignItems:"center",justifyContent:"space-between"},masterName:{color:text,fontSize:13,fontWeight:"700"},conversation:{backgroundColor:panel,borderColor:line,borderWidth:1,borderRadius:12,padding:14,marginBottom:8,flexDirection:"row",alignItems:"center",gap:10},time:{color:"#887982",fontSize:9,marginTop:6},empty:{color:muted,fontSize:12,lineHeight:18,padding:16,backgroundColor:panel,borderRadius:12,marginTop:8},message:{maxWidth:"86%",padding:12,borderRadius:14,marginBottom:9},mine:{backgroundColor:"#3A1725",alignSelf:"flex-end",borderBottomRightRadius:4},theirs:{backgroundColor:panel,alignSelf:"flex-start",borderBottomLeftRadius:4},messageText:{color:text,fontSize:13,lineHeight:19},composer:{flexDirection:"row",alignItems:"flex-end",gap:8,marginTop:14},input:{flex:1,minHeight:44,maxHeight:110,backgroundColor:panel,borderColor:line,borderWidth:1,borderRadius:13,padding:12,color:text,fontSize:13},send:{width:44,height:44,borderRadius:14,backgroundColor:wine,alignItems:"center",justifyContent:"center"},sendText:{color:"#FFF",fontSize:22,fontWeight:"800"},notice:{backgroundColor:panel,borderWidth:1,borderColor:line,borderRadius:13,padding:14,marginBottom:8},noticeUnread:{borderColor:"#9B4A67"},statsGrid:{flexDirection:"row",flexWrap:"wrap",gap:9,marginTop:10},stat:{width:"48%",backgroundColor:panel,borderWidth:1,borderColor:line,borderRadius:14,padding:16},statNum:{color:gold,fontSize:28,fontWeight:"800"}
});
