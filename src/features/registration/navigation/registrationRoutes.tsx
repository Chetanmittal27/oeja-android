import type React from "react";
import { REGISTRATION_TABLE, type RegistrationRouteName } from "./registrationPaths";

import { CreateAccountScreen } from "../screens/account/CreateAccountScreen";
import { EmailSignInScreen } from "../screens/account/EmailSignInScreen";

/** Typed as a full Record, so forgetting a screen from the table is a compile error. */
const components: Record<RegistrationRouteName, React.ComponentType<any>> = {
  CreateAccount: CreateAccountScreen,
  EmailSignIn: EmailSignInScreen
};

export const REGISTRATION_ROUTES = REGISTRATION_TABLE.map((row) => ({
  name: row.name,
  path: row.path,
  component: components[row.name]
}));
