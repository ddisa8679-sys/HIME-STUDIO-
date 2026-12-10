import React from "react";
import { View } from "react-native";
import GoldMonogram from "../assets/hime-monogram-gold.svg";
import BurgundyBlossom from "../assets/hime-monogram-burgundy.svg";

type Props = { size?: number };

export default function HimeMonogram({ size = 96 }: Props) {
  return (
    <View style={{ width: size, height: size }}>
      <GoldMonogram
        width={size * 0.4375}
        height={size * 0.625}
        style={{ position: "absolute", left: size * 0.28125, top: size * 0.1875 }}
      />
      <BurgundyBlossom
        width={size * 0.0625}
        height={size * 0.083333}
        style={{ position: "absolute", left: size * 0.4719, top: size * 0.4607 }}
      />
    </View>
  );
}
