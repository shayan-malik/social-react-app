import { signOut } from "firebase/auth";
import { auth } from "../firebase";

export default function LogoutButton({ onDone }) {
  return (
    <button
      type="button"
      onClick={async () => {
        await signOut(auth);
        onDone?.();
      }}
    >
      Sign out
    </button>
  );
}

