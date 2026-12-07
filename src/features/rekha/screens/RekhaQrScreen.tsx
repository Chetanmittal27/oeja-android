import React from "react";
import { useRoute, type RouteProp } from "@react-navigation/native";
import type { AppStackParamList } from "@/app/navigation/navigationTypes";
import { DataState } from "@/components/ui";
import { QrRequestCard } from "@/features/rekha/components/visit/QrRequestCard";
import { VisitFrame } from "@/features/rekha/components/visit/VisitFrame";
import { Notice } from "@/features/rekha/components/visit/VisitParts";
import { useVisitChat } from "@/features/rekha/hooks/rekhaVisitHooks";

/** Payment requests are chat messages of type qr_payment_request; there is no separate list endpoint. */
export function RekhaQrScreen() {
  const { params } = useRoute<RouteProp<AppStackParamList, "RekhaQr">>();
  const bookingId = params?.bookingId;
  const chat = useVisitChat(bookingId);
  const requests = [...(chat.data ?? [])].filter((m) => m.qr).reverse();

  return (
    <VisitFrame title="Payment requests" bookingId={bookingId}>
      {(booking) => (
        <>
          <Notice title="Check before you pay">
            The hospital or lab may ask the worker to collect a payment by QR code. Check the payee name and amount. Oeja does not transfer money for these requests: you pay the hospital or lab yourself.
          </Notice>
          <DataState
            loading={chat.isLoading}
            error={chat.isError && !chat.data}
            empty={requests.length === 0}
            emptyMessage="No payment requests for this booking."
            onRetry={() => void chat.refetch()}
          >
            {requests.map((m) => <QrRequestCard key={m.id} bookingId={booking.id} message={m} />)}
          </DataState>
        </>
      )}
    </VisitFrame>
  );
}
