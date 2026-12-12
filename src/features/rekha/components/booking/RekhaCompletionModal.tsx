import { useRef } from "react";
import { useNavigation, type NavigationProp } from "@react-navigation/native";
import type { AppStackParamList } from "@/app/navigation/navigationTypes";
import SuccessModal from "@/components/ui/SuccessModal";
import { bookingRef } from "../../services/rekhaService";

export function RekhaCompletionModal({ bookingId }: { bookingId?: string }) {
  const navigation = useNavigation<NavigationProp<AppStackParamList>>();
  const leaving = useRef(false);

  function finish() {
    if (leaving.current) return;
    leaving.current = true;
    navigation.reset({
      index: 1,
      routes: [{ name: "MainTabs", params: { screen: "Home" } }, { name: "RekhaBookings" }],
    });
  }

  return (
    <SuccessModal visible title={bookingId ? "Transaction complete" : "Transaction complete (demo)"}
      message={bookingId ? `Your Rekha booking is confirmed.\nBooking ref ${bookingRef(bookingId)}`
        : "This is a preview. No money was charged and your booking was not confirmed."}
      buttonText="Go to My Bookings" onClose={finish} />
  );
}
