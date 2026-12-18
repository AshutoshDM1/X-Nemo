import { Image } from "expo-image";
import { View } from "react-native";

const COLLAGE_ITEMS = [
  {
    id: "top",
    uri: "https://images.unsplash.com/photo-1664076458686-3449062080ac?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=NHwxMjA3fDA&ixlib=rb-4.1.0&q=80&w=400",
    containerClass: "left-[96px] top-[0px] z-10 h-[72px] w-[108px]",
  },
  {
    id: "upper-left",
    uri: "https://images.unsplash.com/photo-1613915617430-8ab0fd7c6baf?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=NHwxMjA3fDA&ixlib=rb-4.1.0&q=80&w=400",
    containerClass: "left-[24px] top-[34px] z-20 h-[78px] w-[112px]",
  },
  {
    id: "upper-right",
    uri: "https://images.unsplash.com/photo-1549298222-1c31e8915347?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=NHwxMjA3fDA&ixlib=rb-4.1.0&q=80&w=400",
    containerClass: "right-[24px] top-[34px] z-20 h-[78px] w-[112px]",
  },
  {
    id: "mid-left",
    uri: "https://images.unsplash.com/photo-1490013616775-3ca8865fb129?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=NHwxMjA3fDA&ixlib=rb-4.1.0&q=80&w=400",
    containerClass: "left-[0px] top-[88px] z-30 h-[76px] w-[106px]",
  },
  {
    id: "mid-right",
    uri: "https://images.unsplash.com/flagged/photo-1570733117311-d990c3816c47?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=NHwxMjA3fDA&ixlib=rb-4.1.0&q=80&w=400",
    containerClass: "right-[0px] top-[88px] z-30 h-[76px] w-[106px]",
  },
  {
    id: "lower-left",
    uri: "https://images.unsplash.com/photo-1601993957728-1e56ab70c5a8?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=NHwxMjA3fDA&ixlib=rb-4.1.0&q=80&w=400",
    containerClass: "left-[28px] top-[142px] z-40 h-[78px] w-[112px]",
  },
  {
    id: "lower-right",
    uri: "https://plus.unsplash.com/premium_photo-1681412205172-8c06ca667689?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=NHwxMjA3fDA&ixlib=rb-4.1.0&q=80&w=400",
    containerClass: "right-[28px] top-[142px] z-40 h-[78px] w-[112px]",
  },
  {
    id: "bottom",
    uri: "https://plus.unsplash.com/premium_photo-1705091981812-fa8771cba03a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=NHwxMjA3fDA&ixlib=rb-4.1.0&q=80&w=400",
    containerClass: "left-[94px] top-[178px] z-50 h-[78px] w-[112px]",
  },
] as const;

export function SplashCollage() {
  return (
    <View className="relative h-[260px] w-[300px]">
      {COLLAGE_ITEMS.map((item) => (
        <View
          key={item.id}
          className={`absolute overflow-hidden rounded-[16px] border border-[#E5E7EB] bg-white shadow-sm ${item.containerClass}`}
        >
          <Image
            source={{ uri: item.uri }}
            style={{ width: "100%", height: "100%" }}
            contentFit="cover"
            transition={250}
          />
        </View>
      ))}
    </View>
  );
}
