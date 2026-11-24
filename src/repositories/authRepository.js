import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { auth } from "../services/firebase";

export const authRepository = {
  signIn(email, password) {
    return signInWithEmailAndPassword(auth, email.trim(), password);
  },
  signOut() {
    return signOut(auth);
  }
};
