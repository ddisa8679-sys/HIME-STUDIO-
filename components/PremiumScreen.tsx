import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Alert, TouchableOpacity } from "react-native";
import PremiumIcon from "./PremiumIcon";

const wine="#7A263F";
function Plan({name,subtitle,features,tag}:{name:string;subtitle:string;features:string[];tag:string}) {
 return <View style={s.card}><Text style={s.tag}>{tag}</Text><Text style={s.name}>{name}</Text><Text style={s.subtitle}>{subtitle}</Text>{features.map(x=><View key={x} style={s.featureRow}><PremiumIcon name="sparkle" size={14} color="#D7A6B6"/><Text style={s.feature}>{x}</Text></View>)}<TouchableOpacity style={s.button} onPress={()=>Alert.alert("Скоро в HIME","Оплата и оформление подписки появятся после подключения платёжного провайдера. Сейчас списаний нет.")}><Text style={s.buttonText}>Скоро будет доступно</Text></TouchableOpacity></View>;
}
export default function PremiumScreen(){
 return <ScrollView style={s.wrap} contentContainerStyle={s.content}>
  <View style={s.hero}><Text style={s.eyebrow}>HIME MEMBERSHIP</Text><Text style={s.title}>Больше возможностей. Больше красоты.</Text><Text style={s.copy}>Дополнительные инструменты для клиентов и мастеров. Основные функции HIME останутся бесплатными.</Text></View>
  <Plan tag="FOR CLIENTS" name="PREMIUM CLIENT" subtitle="Больше вдохновения и персональных возможностей." features={["Расширенное избранное","Премиальные коллекции дизайнов","Персональные рекомендации","Ранний доступ к новым функциям"]}/>
  <Plan tag="FOR NAIL ARTISTS" name="HIME PRO MASTER" subtitle="Инструменты для развития и продвижения." features={["Расширенное портфолио","Статистика просмотров и интереса","AI-помощник для описаний работ","Дополнительные инструменты продвижения"]}/>
  <Plan tag="ALL ACCESS" name="PREMIUM ALL" subtitle="Объединённый пакет для клиентов и мастеров." features={["Все возможности Premium Client","Все возможности HIME PRO","Эксклюзивные темы профиля","Ранний доступ к экспериментальным функциям"]}/>
  <Text style={s.disclaimer}>Цены, периодичность и оплата пока не настроены. Никаких реальных платежей этот экран не принимает. Функции, требующие AI или продвижения, будут включаться только после подключения соответствующих сервисов.</Text>
 </ScrollView>
}
const s=StyleSheet.create({wrap:{flex:1,backgroundColor:"#090709"},content:{padding:17,paddingBottom:40},hero:{backgroundColor:wine,borderRadius:22,padding:22,marginBottom:12},eyebrow:{fontSize:9,letterSpacing:2,color:"#E8C9D2",fontWeight:"800"},title:{fontSize:27,lineHeight:33,fontWeight:"600",fontFamily:"Georgia",color:"#FFF5F6",marginTop:12},copy:{fontSize:12,lineHeight:19,color:"#F0DDE2",marginTop:10},card:{backgroundColor:"#151014",borderRadius:18,padding:19,marginTop:12,borderWidth:1,borderColor:"#432331"},tag:{fontSize:9,letterSpacing:1.7,fontWeight:"800",color:"#D7A6B6"},name:{fontSize:20,fontWeight:"700",fontFamily:"Georgia",color:"#F5EDF0",marginTop:8},subtitle:{fontSize:12,color:"#A89AA0",lineHeight:18,marginTop:5,marginBottom:10},feature:{fontSize:12,color:"#D6C6CC",paddingVertical:7,flex:1},featureRow:{flexDirection:"row",alignItems:"center",gap:10,paddingVertical:2},button:{backgroundColor:"#27121A",borderWidth:1,borderColor:"#6A2B43",borderRadius:10,padding:13,alignItems:"center",marginTop:10},buttonText:{fontSize:11,fontWeight:"800",color:"#E7B8C6"},disclaimer:{fontSize:10,color:"#8F7D84",lineHeight:16,marginTop:16}});
