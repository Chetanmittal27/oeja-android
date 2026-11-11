import React from "react";
import { DoctorRegistrationProvider } from "./DoctorRegistrationContext";
import { PartnerRegistrationProvider } from "./PartnerRegistrationContext";
import { VolunteerRegistrationProvider } from "./VolunteerRegistrationContext";

/**
 * The three registration wizards each keep their answers in a context. They used to live in
 * three different Expo-Router layouts; now one wrapper around the auth navigator provides all of
 * them, so a wizard keeps its data for as long as the person is on the signed-out screens.
 * Leaving the signed-out area (sign-in) unmounts this wrapper and discards the answers.
 */
export function RegistrationProviders({ children }: React.PropsWithChildren) {
  return (
    <VolunteerRegistrationProvider>
      <DoctorRegistrationProvider>
        <PartnerRegistrationProvider>{children}</PartnerRegistrationProvider>
      </DoctorRegistrationProvider>
    </VolunteerRegistrationProvider>
  );
}
